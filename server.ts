import express from 'express';
import path from 'path';
import fs from 'fs';
import axios from 'axios';

const app = express();
const PORT = 3000;

app.use(express.json());

const DATA_FILE = path.join(process.cwd(), 'data', 'draws.json');
const LOTTO_FILE = path.join(process.cwd(), 'data', 'lotto.json');

// Ensure data directory exists
if (!fs.existsSync(path.join(process.cwd(), 'data'))) {
  fs.mkdirSync(path.join(process.cwd(), 'data'), { recursive: true });
}
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, '[]', 'utf-8');
}
if (!fs.existsSync(LOTTO_FILE)) {
  fs.writeFileSync(LOTTO_FILE, '[]', 'utf-8');
}

// Function to read draws
function getDraws(file: string = DATA_FILE) {
  try {
    const raw = fs.readFileSync(file, 'utf-8');
    return JSON.parse(raw);
  } catch (e) {
    console.error('Error reading data:', e);
    return [];
  }
}

// Function to write draws
function saveDraws(draws: any[], file: string = DATA_FILE) {
  try {
    fs.writeFileSync(file, JSON.stringify(draws, null, 2), 'utf-8');
  } catch (e) {
    console.error('Error writing data:', e);
  }
}

// API Routes
app.get('/api/draws', (req, res) => {
  res.json(getDraws());
});

app.get('/api/lotto', (req, res) => {
  res.json(getDraws(LOTTO_FILE));
});

app.post('/api/draws', (req, res) => {
  const newDraw = req.body;
  const draws = getDraws();
  
  const existing = draws.find((d: any) => d.drwNo === newDraw.drwNo);
  if (existing) {
    Object.assign(existing, newDraw);
  } else {
    draws.push(newDraw);
  }
  
  // Sort descending by draw number
  draws.sort((a: any, b: any) => b.drwNo - a.drwNo);
  saveDraws(draws);
  
  res.json({ success: true, draw: newDraw });
});

async function syncLatestDraw() {
  const result: any = { pension: { success: false, message: '' }, lotto: { success: false, message: '' } };

  try {
    const url = 'https://m.search.naver.com/search.naver?query=%EC%97%B0%EA%B8%88%EB%B3%B5%EA%B6%8C%20%EB%8B%B9%EC%B2%A8%EB%B2%88%ED%98%B8';
    const r = await axios.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const t = r.data.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

    const mDate = t.match(/(\d+)회차\s+\((\d{4}\.\d{2}\.\d{2}\.)\)/);
    const m1 = t.match(/1등.*?(\d+조)\s+(\d)\s+(\d)\s+(\d)\s+(\d)\s+(\d)\s+(\d)/);
    const m2 = t.match(/보너스.*?각조\s+(\d)\s+(\d)\s+(\d)\s+(\d)\s+(\d)\s+(\d)/);

    if (mDate && m1 && m2) {
      const drwNo = parseInt(mDate[1], 10);
      const date = mDate[2].replace(/\./g, '-').slice(0, 10);
      
      const newDraw = {
        drwNo,
        date,
        win: { jo: parseInt(m1[1].replace('조', ''), 10), num: m1.slice(2, 8).map(n => parseInt(n, 10)) },
        bonus: { num: m2.slice(1, 7).map(n => parseInt(n, 10)) }
      };

      const draws = getDraws();
      const existing = draws.find((d: any) => d.drwNo === newDraw.drwNo);
      
      if (!existing) {
        draws.push(newDraw);
        draws.sort((a: any, b: any) => b.drwNo - a.drwNo);
        saveDraws(draws);
        console.log('Synced new draw:', drwNo);
        result.pension = { success: true, updated: true, draw: newDraw };
      } else {
        Object.assign(existing, newDraw);
        saveDraws(draws);
        result.pension = { success: true, updated: false, draw: existing };
      }
    } else {
      result.pension = { success: false, message: 'Parsing failed' };
    }
  } catch (err: any) {
    console.error('Error syncing latest pension draw:', err.message);
    result.pension = { success: false, message: err.message };
  }

  // Lotto sync
  try {
    const url = 'https://m.search.naver.com/search.naver?query=%EB%A1%9C%EB%98%90%20%EB%8B%B9%EC%B2%A8%EB%B2%88%ED%98%B8';
    const r = await axios.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const t = r.data.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

    const mDate = t.match(/(\d+)회차\s+\((\d{4}\.\d{2}\.\d{2}\.)\)/);
    const mNum = t.match(/당첨판매점\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+1등/);

    if (mDate && mNum) {
      const drwNo = parseInt(mDate[1], 10);
      const date = mDate[2].replace(/\./g, '-').slice(0, 10);
      
      const nums = mNum.slice(1, 8).map(n => parseInt(n, 10));
      
      const newDraw = {
        drwNo,
        date,
        win: { num: nums.slice(0, 6) },
        bonus: { num: [nums[6]] }
      };

      const draws = getDraws(LOTTO_FILE);
      const existing = draws.find((d: any) => d.drwNo === newDraw.drwNo);
      
      if (!existing) {
        draws.push(newDraw);
        draws.sort((a: any, b: any) => b.drwNo - a.drwNo);
        saveDraws(draws, LOTTO_FILE);
        console.log('Synced new lotto draw:', drwNo);
        result.lotto = { success: true, updated: true, draw: newDraw };
      } else {
        Object.assign(existing, newDraw);
        saveDraws(draws, LOTTO_FILE);
        result.lotto = { success: true, updated: false, draw: existing };
      }
    } else {
      result.lotto = { success: false, message: 'Parsing failed' };
    }
  } catch (err: any) {
    console.error('Error syncing latest lotto draw:', err.message);
    result.lotto = { success: false, message: err.message };
  }

  return { success: true, result };
}

app.post('/api/sync', async (req, res) => {
  const result = await syncLatestDraw();
  res.json(result);
});


async function startServer() {
  // Sync the latest draw on startup
  syncLatestDraw();

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
