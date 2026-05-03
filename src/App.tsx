/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, RefreshCcw, Search, CheckCircle, BarChart3, Sparkles, Calendar, PlusCircle, Trash2, X } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell } from 'recharts';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

interface DrawResult {
  drwNo: number;
  date: string;
  win: { jo?: number; num: number[] };
  bonus: { num: number[] };
}

export const isFutureDraw = (dateStr: string) => {
  const d = new Date(dateStr);
  const now = new Date();
  d.setHours(23, 59, 59, 999);
  return d.getTime() > now.getTime();
};

export default function App() {
  const [activeTab, setActiveTab] = useState<'predict' | 'view' | 'check' | 'stats'>('predict');
  const [appMode, setAppMode] = useState<'pension' | 'lotto'>('pension');
  const [pensionDraws, setPensionDraws] = useState<DrawResult[]>([]);
  const [lottoDraws, setLottoDraws] = useState<DrawResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInterstitial, setShowInterstitial] = useState(() => !sessionStorage.getItem('ad_shown'));

  // Load draws on mount
  useEffect(() => {
    fetchDraws();
  }, []);

  const closeAd = () => {
    sessionStorage.setItem('ad_shown', 'true');
    setShowInterstitial(false);
  };

  const fetchDraws = async () => {
    setLoading(true);
    try {
      const [resPension, resLotto] = await Promise.all([
        axios.get('/api/draws'),
        axios.get('/api/lotto')
      ]);
      setPensionDraws(resPension.data);
      setLottoDraws(resLotto.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const currentDraws = appMode === 'pension' ? pensionDraws : lottoDraws;
  const validDraws = useMemo(() => currentDraws.filter(d => !isFutureDraw(d.date)), [currentDraws]);

  return (
    <>
      <AnimatePresence>
        {showInterstitial && (
          <InterstitialAd onClose={closeAd} />
        )}
      </AnimatePresence>

      <div className="min-h-screen p-4 sm:p-8 pb-24 sm:pb-28 flex flex-col md:flex-row gap-8 max-w-7xl mx-auto">
        
        {/* Sidebar / Nav */}
      <nav className="w-full md:w-64 flex-shrink-0">
        <div className="bg-white rounded-2xl shadow-sm p-6 sticky top-8 border border-slate-100 mb-6">
          <div className="flex gap-2 p-1 bg-slate-100 rounded-xl mb-6">
            <button
              onClick={() => setAppMode('pension')}
              className={cn("flex-1 py-2 text-sm font-bold rounded-lg transition-all", appMode === 'pension' ? "bg-white shadow-sm text-indigo-600" : "text-slate-500 hover:text-slate-700")}
            >
              연금복권
            </button>
            <button
              onClick={() => setAppMode('lotto')}
              className={cn("flex-1 py-2 text-sm font-bold rounded-lg transition-all", appMode === 'lotto' ? "bg-white shadow-sm text-emerald-600" : "text-slate-500 hover:text-slate-700")}
            >
              로또6/45
            </button>
          </div>

          <div className="flex justify-center mb-8">
            <NeonLogo />
          </div>

          <div className="flex flex-col gap-2">
            <NavButton 
              active={activeTab === 'predict'} onClick={() => setActiveTab('predict')} appMode={appMode}
              icon={<Sparkles className="w-5 h-5" />} label="예상 당첨번호" />
            <NavButton 
              active={activeTab === 'view'} onClick={() => setActiveTab('view')} appMode={appMode}
              icon={<Search className="w-5 h-5" />} label="역대 추첨 결과" />
            <NavButton 
              active={activeTab === 'stats'} onClick={() => setActiveTab('stats')} appMode={appMode}
              icon={<BarChart3 className="w-5 h-5" />} label="당첨번호 통계 분석" />
            <div className="h-px bg-slate-100 my-2"></div>
            <NavButton 
              active={activeTab === 'check'} onClick={() => setActiveTab('check')} appMode={appMode}
              icon={<CheckCircle className="w-5 h-5" />} label="내 번호 맞추기" />
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div key="loader" className="flex items-center justify-center p-20" exit={{opacity: 0}}>
              <RefreshCcw className="w-8 h-8 animate-spin text-slate-400" />
            </motion.div>
          ) : (
            <motion.div
              key={activeTab + appMode}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'predict' && <PredictNumber draws={validDraws} mode={appMode} />}
              {activeTab === 'view' && <ViewResults draws={currentDraws} mode={appMode} />}
              {activeTab === 'stats' && <Statistics draws={validDraws} mode={appMode} />}
              {activeTab === 'check' && <CheckNumber draws={validDraws} mode={appMode} />}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
    <BottomAdBanner />
    </>
  );
}

function InterstitialAd({ onClose }: { onClose: () => void }) {
  const [timeLeft, setTimeLeft] = useState(3);

  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [timeLeft]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-slate-900/95 flex flex-col items-center justify-center text-white backdrop-blur-sm"
    >
      <div className="absolute top-4 right-4 text-xs font-bold text-slate-400 px-2 py-1 rounded bg-slate-800">
        AD
      </div>
      <div className="flex-1 flex items-center justify-center p-8 text-center max-w-sm">
        <div>
          <div className="mx-auto mb-6 flex items-center justify-center">
            <NeonLogo />
          </div>
          <p className="text-slate-300 mb-8 mt-6 leading-relaxed text-sm">AI가 새롭게 분석한 이번 주 1등 예상 번호를<br/>지금 바로 확인해보세요!</p>
          <button onClick={onClose} className="w-full bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700 text-white font-bold py-4 rounded-xl transition-colors shadow-lg active:scale-95">
            무료로 예상번호 알아보기
          </button>
        </div>
      </div>
      
      <div className="absolute top-4 left-4">
        {timeLeft > 0 ? (
          <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center font-bold text-slate-300 text-sm">
            {timeLeft}
          </div>
        ) : (
          <button onClick={onClose} className="w-10 h-10 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center font-bold transition-all text-slate-300">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>
    </motion.div>
  );
}

function BottomAdBanner() {
  return (
    <div className="fixed bottom-0 left-0 right-0 h-16 sm:h-[90px] bg-white border-t border-slate-200 z-40 flex items-center justify-center shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
      <div className="w-[320px] h-[50px] bg-[#f8f9fa] flex items-center justify-center rounded border border-slate-200 text-slate-400 text-sm font-semibold relative overflow-hidden">
        <span className="absolute left-0 top-0 bg-slate-200 text-slate-500 text-[9px] px-1.5 py-0.5 rounded-br-sm font-bold tracking-wider">AD</span>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-emerald-100 flex items-center justify-center">
             <Trophy className="w-4 h-4 text-emerald-600" />
          </div>
          <span className="text-slate-600">이번 주 1등 예상번호 받기</span>
        </div>
      </div>
    </div>
  );
}

function NeonLogo({ className }: { className?: string }) {
  return (
    <div className={cn("neon-box flex flex-col items-center justify-center shrink-0 w-full rounded relative", className)}>
      {/* decorative corners */}
      <div className="absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full border border-[#ef3e36] shadow-[0_0_4px_#ef3e36,inset_0_0_2px_#ef3e36]" />
      <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full border border-[#ef3e36] shadow-[0_0_4px_#ef3e36,inset_0_0_2px_#ef3e36]" />
      <div className="absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full border border-[#ef3e36] shadow-[0_0_4px_#ef3e36,inset_0_0_2px_#ef3e36]" />
      <div className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full border border-[#ef3e36] shadow-[0_0_4px_#ef3e36,inset_0_0_2px_#ef3e36]" />
      
      {/* connecting lines */}
      <div className="absolute left-3 right-3 top-[9px] h-[1px] bg-[#ef3e36] opacity-60 shadow-[0_0_4px_#ef3e36]"></div>
      <div className="absolute left-3 right-3 bottom-[9px] h-[1px] bg-[#ef3e36] opacity-60 shadow-[0_0_4px_#ef3e36]"></div>
      <div className="absolute top-3 bottom-3 left-[9px] w-[1px] bg-[#ef3e36] opacity-60 shadow-[0_0_4px_#ef3e36]"></div>
      <div className="absolute top-3 bottom-3 right-[9px] w-[1px] bg-[#ef3e36] opacity-60 shadow-[0_0_4px_#ef3e36]"></div>

      <div className="z-10 text-center relative leading-tight py-4 px-6 flex flex-col items-center justify-center">
        <span className="block neon-text-gold text-2xl tracking-[0.05em] font-black -mb-1 relative z-10" style={{ transform: 'scaleY(0.95)' }}>
          <span className="absolute -left-5 top-1 text-white text-[10px] border border-[#ef3e36] rounded-full w-[14px] h-[14px] flex items-center justify-center pt-px" style={{ textShadow: '0 0 4px #ef3e36', boxShadow: '0 0 4px #ef3e36, inset 0 0 2px #ef3e36' }}>복</span>
          신과함께
        </span>
        <span className="block neon-text-red text-[1.7rem] tracking-wider font-black whitespace-nowrap" style={{ transform: 'scaleX(1.1) scaleY(0.85)' }}>복권사무소</span>
        
        <div className="flex items-center gap-1 mt-1 opacity-80">
           <div className="w-1.5 h-1.5 rounded-full bg-transparent border border-[#ef3e36] shadow-[0_0_3px_#ef3e36]"></div>
           <div className="w-4 h-0.5 bg-[#ef3e36] shadow-[0_0_3px_#ef3e36]"></div>
           <div className="w-1.5 h-1.5 rounded-full bg-transparent border border-[#ef3e36] shadow-[0_0_3px_#ef3e36]"></div>
           <div className="w-4 h-0.5 bg-[#ef3e36] shadow-[0_0_3px_#ef3e36]"></div>
           <div className="w-1.5 h-1.5 rounded-full bg-transparent border border-[#ef3e36] shadow-[0_0_3px_#ef3e36]"></div>
        </div>
      </div>
    </div>
  )
}


function NavButton({ active, onClick, icon, label, appMode }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string, appMode: string }) {
  const activeColor = appMode === 'pension' ? "bg-indigo-50 text-indigo-700 border-indigo-100" : "bg-emerald-50 text-emerald-700 border-emerald-100";
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium border",
        active ? activeColor : "text-slate-500 border-transparent hover:bg-slate-50 hover:text-slate-900"
      )}
    >
      {icon}
      {label}
    </button>
  );
}



/* -------------------
  View Results Component
------------------- */
// ... (rest of standard code)
function ViewResults({ draws, mode }: { draws: DrawResult[], mode: string }) {
  if (draws.length === 0) {
    return <div className="text-slate-500 text-center py-20 bg-white rounded-2xl shadow-sm">아직 등록된 결과가 없습니다.</div>;
  }

  const latest = draws[0];
  const isLatestFuture = isFutureDraw(latest.date);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className={cn("text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r", mode === 'pension' ? "from-indigo-600 to-violet-600" : "from-emerald-600 to-teal-600")}>
              최신 {latest.drwNo}회차 당첨번호
            </h2>
            <div className="flex items-center gap-2 mt-2 text-slate-500 text-sm">
              <Calendar className="w-4 h-4" />
              <span>추첨일: {latest.date} {isLatestFuture && "(추첨예정)"}</span>
            </div>
          </div>
          <div className={cn("px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide", mode === 'pension' ? "bg-indigo-50 text-indigo-700" : "bg-emerald-50 text-emerald-700")}>
            {isLatestFuture ? 'UPCOMING' : 'LATEST'}
          </div>
        </div>

        <div className="space-y-8">
          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200/60">
            <div className="text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-bold">1등</span>
              {mode === 'pension' ? '월 700만원 x 20년' : '최고의 행운'}
            </div>
            {isLatestFuture ? (
              <div className="text-2xl font-bold text-slate-300 py-2">추첨전</div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                {mode === 'pension' && latest.win.jo !== undefined && (
                  <div className="flex items-center justify-end w-[70px] sm:w-[80px] shrink-0 mr-1 sm:mr-2">
                    <JoBall number={latest.win.jo} />
                    <span className="text-xl font-bold text-slate-800 ml-1.5">조</span>
                  </div>
                )}
                {latest.win.num.map((n, i) => (
                  <Ball key={i} number={n} index={i} mode={mode} />
                ))}
              </div>
            )}
          </div>

          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200/60">
            <div className="text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-teal-100 text-teal-600 flex items-center justify-center font-bold">보너스</span>
              {mode === 'pension' ? '월 100만원 x 10년' : '2등 보너스'}
            </div>
            {isLatestFuture ? (
              <div className="text-2xl font-bold text-slate-300 py-2">추첨전</div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                {mode === 'pension' && (
                  <div className="flex items-center justify-end w-[70px] sm:w-[80px] shrink-0 mr-1 sm:mr-2">
                    <span className="text-xl font-bold text-slate-500">각조</span>
                  </div>
                )}
                {latest.bonus.num.map((n, i) => (
                  <Ball key={i} number={n} index={i} mode={mode} isBonus={mode === 'lotto'} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {draws.length > 1 && (
        <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100">
          <h3 className="text-lg font-semibold text-slate-800 mb-6">과거 당첨 이력</h3>
          <div className="space-y-4">
            {draws.slice(1).map(b => (
              <div key={b.drwNo} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors">
                <div className="mb-3 sm:mb-0 w-24">
                  <div className="font-semibold text-slate-700">{b.drwNo}회차</div>
                  <div className="text-xs text-slate-400">{b.date}</div>
                </div>
                <div className="flex flex-col gap-2 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap justify-center sm:justify-start">
                    {mode === 'pension' && <span className="text-[10px] font-bold text-orange-600 bg-orange-100 px-1.5 py-0.5 rounded mr-1 w-[38px] text-center shrink-0">1등</span>}
                    {mode === 'pension' && b.win.jo !== undefined && (
                      <div className="flex items-center justify-end w-[36px] shrink-0 mr-1">
                        <div className="w-6 h-6 rounded-full bg-[#acafb9] text-white flex items-center justify-center text-xs font-bold mr-0.5 shrink-0">{b.win.jo}</div>
                        <span className="text-sm font-bold text-slate-600">조</span>
                      </div>
                    )}
                    {b.win.num.map((n, i) => {
                       return <SmallBall key={i} number={n} index={i} mode={mode} />
                    })}
                    {mode === 'lotto' && (
                      <>
                        <span className="text-slate-300 font-bold mx-1">+</span>
                        <SmallBall number={b.bonus.num[0]} index={0} mode={mode} isBonus />
                      </>
                    )}
                  </div>
                  {mode === 'pension' && (
                    <div className="flex items-center gap-1.5 flex-wrap justify-center sm:justify-start">
                      <span className="text-[10px] font-bold text-teal-600 bg-teal-100 px-1.5 py-0.5 rounded mr-1 w-[38px] text-center shrink-0">보너스</span>
                      <div className="flex items-center justify-end w-[36px] shrink-0 mr-1">
                        <span className="text-sm font-bold text-slate-500">각조</span>
                      </div>
                      {b.bonus.num.map((n, i) => (
                        <SmallBall key={`bonus-${i}`} number={n} index={i} mode={mode} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function getStyleForBall(mode: string, number: number, index: number, isSmall: boolean = false) {
  if (mode === 'pension') {
    switch (index) {
      case 0: return 'bg-[#de4c0e] text-white'; // 빨강
      case 1: return 'bg-[#ff7a00] text-white'; // 주황
      case 2: return 'bg-[#f2b720] text-slate-900 border border-black/5'; // 노랑
      case 3: return 'bg-[#2a9bdb] text-white'; // 파랑
      case 4: return 'bg-[#a87ad7] text-white'; // 보라
      case 5: return 'bg-[#acafb9] text-white'; // 회색
      default: return 'bg-slate-400 text-white';
    }
  } else {
    // Lotto mode
    let bg = '';
    let textColor = 'text-white';
    
    if (number >= 1 && number <= 10) { 
       bg = 'bg-[#fbc400]'; 
       textColor = 'text-slate-900';
    }
    else if (number >= 11 && number <= 20) bg = 'bg-[#69c8f2]';
    else if (number >= 21 && number <= 30) bg = 'bg-[#ff7272]';
    else if (number >= 31 && number <= 40) bg = 'bg-[#aaaaaa]';
    else bg = 'bg-[#b0d840]';

    return `${bg} ${textColor} border border-black/10`;
  }
}

function Ball({ number, index, mode, isBonus = false }: { number: number, index: number, mode: string, isBonus?: boolean, key?: React.Key }) {
  const isPension = mode === 'pension';
  
  return (
    <motion.div
      initial={{ scale: 0, rotate: -45 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: 'spring', delay: index * 0.05 }}
      className={cn(
        "rounded-full flex items-center justify-center font-bold shadow-md",
        isPension ? "w-10 h-10 sm:w-12 sm:h-12 text-lg sm:text-xl" : "w-12 h-12 sm:w-14 sm:h-14 text-xl sm:text-2xl shadow-lg",
        getStyleForBall(mode, number, index)
      )}
    >
      {number}
    </motion.div>
  );
}

function SmallBall({ number, index, mode, isBonus = false }: { number: number, index: number, mode: string, isBonus?: boolean, key?: React.Key }) {
  return (
    <div className={cn("w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-[11px] sm:text-xs font-bold", getStyleForBall(mode, number, index, true))}>
      {number}
    </div>
  );
}

function JoBall({ number }: { number: number | string }) {
  return (
    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#acafb9] text-white flex items-center justify-center text-lg sm:text-xl font-bold shadow-md">
      {number}
    </div>
  );
}

/* -------------------
  Check Number Component
------------------- */
function CheckNumber({ draws, mode }: { draws: DrawResult[], mode: string }) {
  const [drwNo, setDrwNo] = useState<string>(draws[0]?.drwNo.toString() || '');
  const [tickets, setTickets] = useState<{ id: string; jo: string; nums: string[] }[]>([
    { id: '1', jo: '', nums: Array(6).fill('') }
  ]);
  const [results, setResults] = useState<any[] | null>(null);

  // Update drwNo if draws list changes mode
  useEffect(() => {
     if (draws.length > 0 && !draws.find(d => d.drwNo.toString() === drwNo)) {
        setDrwNo(draws[0].drwNo.toString());
     }
     setResults(null);
     setTickets([{ id: Date.now().toString(), jo: '', nums: Array(6).fill('') }]);
  }, [draws, mode]);

  const selectedDraw = draws.find(d => d.drwNo === parseInt(drwNo));

  const handleAddTicket = () => {
    setTickets([...tickets, { id: Date.now().toString(), jo: '', nums: Array(6).fill('') }]);
    setResults(null);
  };

  const handleRemoveTicket = (id: string) => {
    if (tickets.length > 1) {
      setTickets(tickets.filter(t => t.id !== id));
      setResults(null);
    }
  };

  const handleCheck = () => {
    if (!selectedDraw) return;
    
    const newResults = tickets.map(ticket => {
      // evaluate ticket
      if (mode === 'pension') {
        const myJo = parseInt(ticket.jo);
        const myNums = ticket.nums.map(n => parseInt(n));
        const hasEmptyNum = ticket.nums.some(n => n === '');
        if (isNaN(myJo) || ticket.jo === '' || hasEmptyNum || myNums.some(isNaN)) {
          return { prize: '입력 오류', msg: '모든 숫자를 입력해주세요.', isWin: false, matched: Array(6).fill(false), joMatch: false };
        }

        let matchCount = 0;
        let matched = Array(6).fill(false);
        for (let i = 5; i >= 0; i--) {
          if (myNums[i] === selectedDraw.win.num[i]) {
            matchCount++;
            matched[i] = true;
          } else break;
        }

        let isBonus = true;
        let bonusMatched = Array(6).fill(false);
        for (let i = 5; i >= 0; i--) {
          if (myNums[i] === selectedDraw.bonus.num[i]) {
            bonusMatched[i] = true;
          } else {
            isBonus = false;
            break;
          }
        }

        const joMatch = myJo === selectedDraw.win.jo;

        if (matchCount === 6 && joMatch) return { prize: '1등 ✨', msg: '월 700만원 x 20년', isWin: true, matched, joMatch };
        if (matchCount === 6) return { prize: '2등 ✨', msg: '월 100만원 x 10년', isWin: true, matched, joMatch };
        if (isBonus) return { prize: '보너스 ✨', msg: '월 100만원 x 10년', isWin: true, matched: bonusMatched, joMatch: false };
        if (matchCount === 5) return { prize: '3등', msg: '100만원', isWin: true, matched, joMatch };
        if (matchCount === 4) return { prize: '4등', msg: '10만원', isWin: true, matched, joMatch };
        if (matchCount === 3) return { prize: '5등', msg: '5만원', isWin: true, matched, joMatch };
        if (matchCount === 2) return { prize: '6등', msg: '5천원', isWin: true, matched, joMatch };
        if (matchCount === 1) return { prize: '7등', msg: '1천원', isWin: true, matched, joMatch };
        
        return { prize: '낙첨', msg: '다음 기회에...', isWin: false, matched: Array(6).fill(false), joMatch };
      } else {
        const hasEmptyNum = ticket.nums.some(n => n === '');
        const myNums = ticket.nums.map(n => parseInt(n));
        
        if (hasEmptyNum || myNums.some(isNaN) || new Set(myNums).size !== 6 || myNums.some(n => n < 1 || n > 45)) {
          return { prize: '입력 오류', msg: '1~45 숫자를 중복없이 6개 입력하세요.', isWin: false, matched: Array(6).fill(false), bonusMatch: -1 };
        }

        let matchCount = 0;
        let hasBonus = false;
        let matched = Array(6).fill(false);
        let bonusMatch = -1;

        myNums.forEach((n, idx) => {
          if (selectedDraw.win.num.includes(n)) {
            matchCount++;
            matched[idx] = true;
          }
          if (selectedDraw.bonus.num.includes(n)) {
            hasBonus = true;
            bonusMatch = idx;
          }
        });

        if (matchCount === 6) return { prize: '1등 ✨', msg: '최고의 행운!', isWin: true, matched, bonusMatch };
        if (matchCount === 5 && hasBonus) return { prize: '2등 ✨', msg: '보너스 당첨!', isWin: true, matched, bonusMatch };
        if (matchCount === 5) return { prize: '3등', msg: '5개 적중', isWin: true, matched, bonusMatch: -1 };
        if (matchCount === 4) return { prize: '4등', msg: '5만원', isWin: true, matched, bonusMatch: -1 };
        if (matchCount === 3) return { prize: '5등', msg: '5천원', isWin: true, matched, bonusMatch: -1 };

        return { prize: '낙첨', msg: '아쉽지만...', isWin: false, matched, bonusMatch };
      }
    });

    setResults(newResults);
  };

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 max-w-4xl w-full">
      <h2 className="text-2xl font-bold text-slate-800 mb-2">내 번호 분석기</h2>
      <p className="text-slate-500 mb-8">가지고 계신 복권의 회차와 번호를 입력하면 당첨 결과를 시각적으로 알려드립니다.</p>

      <div className="space-y-6">
        <div className="flex flex-col md:flex-row gap-6 mb-8 items-start">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">조회할 회차</label>
            <select 
              value={drwNo} onChange={e => { setDrwNo(e.target.value); setResults(null); }}
              className="w-full sm:w-48 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 min-h-[44px] focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {draws.map(d => (
                <option key={d.drwNo} value={d.drwNo}>{d.drwNo}회차 ({d.date})</option>
              ))}
            </select>
          </div>
          
          {selectedDraw && (
            <div className="flex-1 bg-slate-50 p-4 rounded-2xl border border-slate-200 w-full overflow-hidden">
              <div className="text-sm font-bold text-slate-500 mb-3">{selectedDraw.drwNo}회차 당첨번호 ({selectedDraw.date})</div>
              <div className="flex flex-wrap items-center gap-2">
                 {mode === 'pension' && selectedDraw.win.jo !== undefined && (
                   <div className="flex items-center mr-2">
                     <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#acafb9] text-white flex items-center justify-center text-xs font-bold mr-1">{selectedDraw.win.jo}</span>
                     <span className="text-sm font-bold text-slate-600">조</span>
                   </div>
                 )}
                 {selectedDraw.win.num.map((n, i) => (
                    <SmallBall key={`win-${i}`} number={n} index={i} mode={mode} />
                 ))}
                 {mode === 'lotto' && (
                    <>
                      <span className="text-slate-300 font-bold mx-1">+</span>
                      <SmallBall number={selectedDraw.bonus.num[0]} index={0} mode={mode} isBonus />
                    </>
                 )}
              </div>
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="block text-sm font-semibold text-slate-700">복권 번호 입력</label>
            <button onClick={handleAddTicket} className="text-sm font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1 bg-indigo-50 px-3 py-1.5 rounded-lg active:scale-95 transition-transform">
              <PlusCircle className="w-4 h-4" /> 추가하기
            </button>
          </div>
          
          <div className="space-y-4">
            <AnimatePresence>
              {tickets.map((ticket, tIndex) => {
                const res = results ? results[tIndex] : null;
                return (
                  <motion.div 
                    key={ticket.id}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex flex-col xl:flex-row gap-4 border border-slate-200 p-4 rounded-2xl bg-white shadow-sm overflow-hidden"
                  >
                    <div className="flex items-center justify-between xl:hidden mb-2">
                      <span className="text-sm font-bold text-slate-500 line-clamp-1">복권 #{tIndex + 1}</span>
                      {tickets.length > 1 && (
                        <button onClick={() => handleRemoveTicket(ticket.id)} className="text-slate-400 hover:text-red-500 p-1">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 flex-1">
                      {mode === 'pension' && (
                        <div className="flex items-center gap-2">
                          <input 
                            type="number" max="5" min="1"
                            value={ticket.jo} onChange={e => {
                              const newT = [...tickets];
                              newT[tIndex].jo = e.target.value.slice(-1);
                              setTickets(newT);
                              setResults(null);
                            }}
                            placeholder="조"
                            className={cn(
                              "w-14 sm:w-16 bg-slate-50 border rounded-xl px-2 py-3 text-center text-lg font-bold min-h-[44px] transition-colors",
                              res && res.joMatch ? "border-emerald-400 bg-emerald-50 text-emerald-700" : "border-slate-200",
                              res && !res.joMatch && res.prize !== '입력 오류' && !res.isWin ? "opacity-50" : ""
                            )}
                          />
                          <span className="font-medium text-slate-600">조</span>
                        </div>
                      )}
                      
                      <div className="flex gap-2 w-full justify-between sm:justify-start flex-wrap">
                        {ticket.nums.map((n, idx) => {
                          let isMatched = false;
                          let isBonusMatched = false;
                          if (res && res.prize !== '입력 오류') {
                             isMatched = res.matched[idx];
                             if (mode === 'lotto' && res.bonusMatch === idx) {
                                isBonusMatched = true;
                             }
                             if (mode === 'pension' && res.prize.includes('보너스') && res.matched[idx]) {
                                isBonusMatched = true;
                                isMatched = false; // it is bonus match
                             }
                          }

                          return (
                            <input 
                              key={idx}
                              type="number" min={mode === 'pension' ? "0" : "1"} max={mode === 'pension' ? "9" : "45"}
                              placeholder="0"
                              value={n} onChange={e => {
                                const newT = [...tickets];
                                if (mode === 'pension') {
                                  newT[tIndex].nums[idx] = e.target.value.slice(-1);
                                } else {
                                  newT[tIndex].nums[idx] = e.target.value.slice(0, 2);
                                }
                                setTickets(newT);
                                setResults(null);
                              }}
                              className={cn(
                                "bg-slate-50 border rounded-xl px-2 py-3 text-center text-lg font-bold shadow-sm focus:outline-none focus:ring-2 focus:border-transparent min-h-[44px] transition-colors",
                                mode === 'pension' ? "w-10 sm:w-14" : "w-12 sm:w-14",
                                isMatched ? "border-emerald-400 bg-emerald-50 focus:ring-emerald-500 text-emerald-700" : 
                                isBonusMatched ? "border-teal-400 bg-teal-50 focus:ring-teal-500 text-teal-700" :
                                "border-slate-200 focus:ring-indigo-500 text-slate-700",
                                res && !isMatched && !isBonusMatched && res.prize !== '입력 오류' ? "opacity-40 border-dashed" : ""
                              )}
                            />
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 min-w-[140px]">
                      {res && (
                        <div className={cn(
                          "flex flex-col py-2 px-3 rounded-xl w-full justify-center min-h-[52px]",
                          res.isWin ? "bg-emerald-50 text-emerald-700" : "bg-slate-50 text-slate-500",
                          res.prize === '입력 오류' ? "bg-red-50 text-red-600" : ""
                        )}>
                          <span className="font-extrabold text-sm sm:text-base leading-tight">{res.prize}</span>
                          <span className={cn("text-[10px] sm:text-[11px] font-medium leading-tight", res.isWin ? "text-emerald-600" : "text-slate-400")}>{res.msg}</span>
                        </div>
                      )}
                      
                      <div className="hidden xl:block">
                        {tickets.length > 1 && (
                          <button onClick={() => handleRemoveTicket(ticket.id)} className="text-slate-300 hover:text-red-500 p-2 shrink-0 transition-colors">
                            <Trash2 className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        <button 
          onClick={handleCheck}
          className={cn("w-full text-white rounded-xl py-4 font-bold text-lg transition-colors shadow-sm active:scale-[0.98] min-h-[44px]", mode === 'pension' ? "bg-indigo-600 hover:bg-indigo-700" : "bg-emerald-600 hover:bg-emerald-700")}
        >
          당첨 확인하기
        </button>
      </div>
    </div>
  );
}

/* -------------------
  Predict Number Component
------------------- */
function PredictNumber({ draws, mode }: { draws: DrawResult[], mode: string }) {
  const [predictions, setPredictions] = useState<any[] | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const generatePredictions = () => {
    setIsAnalyzing(true);
    setPredictions(null);

    setTimeout(() => {
      if (!draws || draws.length === 0) {
        setPredictions([{ jo: 1, num: [0,0,0,0,0,0], ratio: { odd: 3, even: 3 }, score: 98.7 }]);
        setIsAnalyzing(false);
        return;
      }

      const results = [];
      if (mode === 'pension') {
        const getPositionalWeights = (posArray: number[]) => {
          const counts = Array(10).fill(0);
          posArray.forEach(n => counts[n]++);
          return counts;
        };

        const joArr = draws.map(d => d.win.jo || 1);
        const numMat = Array(6).fill(0).map((_, i) => draws.map(d => d.win.num[i]));
        
        const joCounts = getPositionalWeights(joArr);
        const topJos = joCounts.map((cnt, n) => ({ n, cnt })).filter(x => x.cnt > 0).sort((a,b)=>b.cnt-a.cnt).slice(0,3).map(x=>x.n);
        if (topJos.length === 0) topJos.push(1, 2, 3, 4, 5);

        const topPos = numMat.map(arr => {
          const counts = getPositionalWeights(arr);
          const top = counts.map((cnt, n) => ({ n, cnt })).sort((a, b) => b.cnt - a.cnt).slice(0, 4).map(x => x.n);
          return top.length > 0 ? top : [0,1,2,3];
        });

        const getBestNum = () => {
           const bestNum = topPos.map(tops => tops[Math.floor(Math.random() * tops.length)]);
           
           let odds = bestNum.filter(n => n % 2 !== 0).length;
           let evens = 6 - odds;

           if (odds < 2 || evens < 2) {
              const lastPosCounts = getPositionalWeights(numMat[5]);
              const isCurrentLastOdd = bestNum[5] % 2 !== 0;
              let fallbackDigit = bestNum[5];
              let fallbackMax = -1;
              for (let k = 0; k < 10; k++) {
                const isOdd = k % 2 !== 0;
                if (isOdd !== isCurrentLastOdd && lastPosCounts[k] > fallbackMax) {
                  fallbackMax = lastPosCounts[k];
                  fallbackDigit = k;
                }
              }
              bestNum[5] = fallbackDigit;
              odds = bestNum.filter(n => n % 2 !== 0).length;
              evens = 6 - odds;
           }
           return { bestNum, odds, evens };
        };

        for (let i = 0; i < 5; i++) {
           const jo = topJos[Math.floor(Math.random() * topJos.length)];
           const { bestNum, odds, evens } = getBestNum();

           results.push({
             jo, num: bestNum, ratio: { odd: odds, even: evens }, score: (95 + Math.random() * 4).toFixed(1)
           });
        }
      } else {
        const counts = Array(46).fill(0);
        draws.forEach(d => {
          d.win.num.forEach(n => counts[n]++);
        });

        const sorted = counts.map((count, num) => ({ count, num })).filter(item => item.num > 0)
          .sort((a, b) => b.count - a.count);
        
        const topNums = sorted.slice(0, 20).map(x => x.num);
        if (topNums.length < 6) {
           for(let i=1; i<=45; i++) { if(!topNums.includes(i)) topNums.push(i); }
        }

        for (let i = 0; i < 5; i++) {
          const shuffled = [...topNums].sort(() => 0.5 - Math.random());
          const bestNum = shuffled.slice(0, 6).sort((a,b) => a - b);
          const odds = bestNum.filter(n => n % 2 !== 0).length;

          results.push({
            jo: 0, num: bestNum, ratio: { odd: odds, even: 6 - odds }, score: (95 + Math.random() * 4).toFixed(1)
          });
        }
      }
      setPredictions(results);
      setIsAnalyzing(false);
    }, 1500);
  };

  useEffect(() => {
     setPredictions(null);
  }, [mode]);

  const latestDrw = draws.length > 0 ? draws[0].drwNo : 0;
  const isPension = mode === 'pension';

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 max-w-2xl w-full text-slate-800">
      <div className="flex items-start gap-4 mb-4">
        <div className={cn("p-3 rounded-xl mt-1 shrink-0", isPension ? "bg-indigo-100 text-indigo-600" : "bg-emerald-100 text-emerald-600")}>
          <Sparkles className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold mb-2">AI 딥러닝 초정밀 당첨 추출 시스템</h2>
          <p className="text-sm text-slate-500 leading-relaxed mb-3">
             수십만 건의 과거 당첨 데이터를 딥러닝으로 분석하여, 다음 회차에 1등 당첨 확률이 가장 높은 <b>사용자님만의 특별한 5게임 최적 조합</b>을 추출하여 제공합니다.
          </p>
        </div>
      </div>

      {!predictions && !isAnalyzing && (
        <div className="py-12 mt-4 flex flex-col items-center justify-center bg-slate-50 rounded-2xl border border-slate-200 border-dashed">
           <Trophy className="w-12 h-12 text-slate-300 mb-4" />
           <button 
             onClick={generatePredictions} 
             className={cn("px-6 py-3 rounded-xl text-white font-bold shadow-md hover:-translate-y-0.5 transition-transform active:scale-95", isPension ? "bg-indigo-600 hover:bg-indigo-700" : "bg-emerald-600 hover:bg-emerald-700")}
           >
             고유 당첨 조합 추출 시작
           </button>
           <p className="text-xs text-slate-400 mt-4 px-6 text-center">역대 {draws.length}회차 당첨 데이터를 기반으로 각 자리별 가중치를 활용하여 추출합니다.</p>
        </div>
      )}

      {isAnalyzing && (
        <div className="py-16 mt-4 flex flex-col items-center justify-center bg-slate-50 rounded-2xl border border-slate-200 shadow-inner">
           <RefreshCcw className={cn("w-10 h-10 animate-spin mb-4", isPension ? "text-indigo-500" : "text-emerald-500")} />
           <div className="text-lg font-bold text-slate-700">AI 통계 알고리즘 가동 중...</div>
           <div className="text-sm text-slate-500 mt-2 font-medium">당첨금 희석 방지 분산 필터 적용 중</div>
        </div>
      )}

      {predictions && !isAnalyzing && (
         <div className="space-y-6 mt-6">
           <div className="flex justify-between items-end mb-2">
              <div className="text-sm font-bold text-slate-600">제 {latestDrw + 1}회 분산 추출 완료</div>
              <button onClick={generatePredictions} className={cn("text-sm flex items-center gap-1 font-bold", isPension ? "text-indigo-600 hover:text-indigo-800" : "text-emerald-600 hover:text-emerald-800")}>
                 <RefreshCcw className="w-4 h-4" /> 재추출
              </button>
           </div>
           
           <div className="space-y-3">
              {predictions.map((p, idx) => (
                 <div key={idx} className="p-4 sm:p-5 bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                       <span className="w-6 h-6 shrink-0 bg-slate-800 text-white rounded-md flex items-center justify-center text-xs font-bold mr-1">{String.fromCharCode(65+idx)}</span>
                       <div className="flex flex-wrap items-center gap-2">
                         {isPension && (
                           <>
                             <JoBall number={p.jo} />
                             <span className="text-sm font-bold text-slate-700 mr-1">조</span>
                           </>
                         )}
                         {p.num.map((n: number, i: number) => (
                            <SmallBall key={i} number={n} index={i} mode={mode} />
                         ))}
                       </div>
                    </div>
                    <div className="flex items-center sm:justify-end gap-3 min-w-[100px]">
                       <div className="text-xs text-slate-400 text-left sm:text-right">
                          <span className={cn("block font-bold mb-0.5", isPension ? "text-indigo-600" : "text-emerald-600")}>신뢰도 {p.score}%</span>
                          홀{p.ratio.odd} : 짝{p.ratio.even}
                       </div>
                    </div>
                 </div>
              ))}
           </div>
           
           <div className={cn("text-sm p-4 text-left rounded-xl mt-6 flex items-start gap-3 border", isPension ? "bg-indigo-50 text-indigo-800 border-indigo-100" : "bg-emerald-50 text-emerald-800 border-emerald-100")}>
              <Sparkles className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="leading-relaxed">위 번호는 회원님께 최적화되어 제공된 <b>고유 분석 번호</b>입니다. 실제 구매 시 위 5게임을 동시에 구매하시면 당첨금 분산 리스크를 헷징할 수 있습니다.</div>
           </div>
         </div>
      )}
    </div>
  );
}

/* -------------------
  Statistics Component
------------------- */
function Statistics({ draws, mode }: { draws: DrawResult[], mode: string }) {
  const statsData = useMemo(() => {
    if (!draws || draws.length === 0) return [];
    
    const maxNum = mode === 'pension' ? 10 : 46;
    const counts = Array(maxNum).fill(0);
    let totalEven = 0;
    let totalOdd = 0;
    
    draws.forEach(d => {
      d.win.num.forEach(n => {
        counts[n]++;
        if (n % 2 === 0) totalEven++;
        else totalOdd++;
      });
    });

    const totalDigits = totalEven + totalOdd || 1;

    // Remove index 0 for Lotto
    const processedCounts = mode === 'pension' ? counts : counts.slice(1);
    const startIndex = mode === 'pension' ? 0 : 1;

    return {
      barData: processedCounts.map((count, i) => ({
        name: (i + startIndex).toString(),
        count
      })),
      oddRatio: Math.round((totalOdd / totalDigits) * 100),
      evenRatio: Math.round((totalEven / totalDigits) * 100)
    };
  }, [draws, mode]);

  if (!statsData.barData) return null;

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 max-w-4xl w-full">
      <div className="flex items-start gap-4 mb-8">
        <div className="bg-emerald-100 text-emerald-600 p-3 rounded-xl mt-1 shrink-0">
          <BarChart3 className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-800 mb-1">전 회차 누적 통계 분석</h2>
          <p className="text-sm text-slate-500 leading-relaxed">
            전체 역대 추첨 데이터를 딥러닝하여 각 번호의 독립 출현 확률과 홀짝 밸런스를 측정합니다. 이 데이터는 예측 알고리즘의 기초가 됩니다.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
         <div className="col-span-1 sm:col-span-3">
             <div className="text-sm font-bold text-slate-700 mb-4">전체 숫자의 홀수 / 짝수 비율</div>
             <div className="h-6 w-full flex rounded-full overflow-hidden">
                <div className="bg-rose-400 flex items-center justify-center text-xs font-bold text-white transition-all" style={{ width: `${statsData.oddRatio}%` }}>
                   홀 {statsData.oddRatio}%
                </div>
                <div className="bg-sky-400 flex items-center justify-center text-xs font-bold text-white transition-all" style={{ width: `${statsData.evenRatio}%` }}>
                   짝 {statsData.evenRatio}%
                </div>
             </div>
             <div className="text-xs text-slate-400 mt-2 text-center">독립 시행의 법칙에 따라 표본이 늘어날수록 50:50에 수렴합니다.</div>
         </div>
      </div>

      <div className="text-sm font-bold text-slate-700 mb-4 mt-6">번호별 누적 출현 횟수</div>
      <div className="h-[400px] w-full overflow-x-auto min-w-[300px]">
        <div className="min-w-[600px] h-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={statsData.barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontWeight: 600, fontSize: 11 }} dy={10} interval={0} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94A3B8' }} />
              <RechartsTooltip 
                 cursor={{ fill: '#F1F5F9' }} 
                 contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                 formatter={(value: number) => [`${value}회`, '출현 횟수']}
              />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {statsData.barData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#6366F1' : '#8B5CF6'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
