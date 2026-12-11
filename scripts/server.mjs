// The server.
//
// Projects 1 to 4 did not need one. The bot ran on a timer and the website
// only showed what was already saved. Now somebody types into a box and
// wants an answer straight away, so something has to be awake and waiting.
// That is this file.
//
// It does two jobs:
//   1. hands the browser the web page
//   2. when the page sends in a submission, asks the judge and sends back
//      the score
//
// The secret key stays here, on the computer running this file. The browser
// only ever sees the page and the scores.
//
// Run it:  node --env-file=.env scripts/server.mjs
// Then open http://localhost:3000

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { judgeIt } from './judge.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';

// The only files the browser is allowed to have. Anything not on this list,
// including the .env file with the key in it, is never sent out.
const PUBLIC_FILES = {
  '/': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/index.html': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/config.json': { file: 'config.json', type: 'application/json; charset=utf-8' },
  '/demo.json': { file: 'docs/demo.json', type: 'application/json; charset=utf-8' },
};

// Nobody needs to send more than this. It stops someone from pasting a whole
// book in and keeping the server busy.
const MAX_BODY_BYTES = 20000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function hasApiKey() {
  return Boolean(
    process.env.GEMINI_API_KEY_2?.trim() ||
      process.env.GEMINI_API_KEY2?.trim() ||
      process.env['GEMINI_API_KEY 2']?.trim() ||
      process.env.GEMINI_API_KEY?.trim()
  );
}

function send(res, status, type, body) {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(body);
}

function sendJSON(res, status, data) {
  send(res, status, 'application/json; charset=utf-8', JSON.stringify(data));
}

async function readBody(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > MAX_BODY_BYTES) throw new Error('That is far too much to send in one go.');
  }
  return body;
}

// The config is read fresh every time, so a learner who changes config.json
// sees the change on the next button press without restarting anything.
async function loadConfig() {
  return JSON.parse(await readFile(path.join(ROOT_DIR, 'config.json'), 'utf8'));
}

async function loadDemo() {
  return JSON.parse(await readFile(path.join(ROOT_DIR, 'docs/demo.json'), 'utf8'));
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const reqPath = url.pathname;

  if (req.method === 'GET' && reqPath === '/api/mode') {
    return sendJSON(res, 200, { demo: !hasApiKey() });
  }

  if (req.method === 'POST' && reqPath === '/api/judge') {
    try {
      const { submission } = JSON.parse(await readBody(req));
      const text = String(submission || '').trim();
      if (!text) return sendJSON(res, 400, { error: 'Type something in the box first.' });

      if (!hasApiKey() || url.searchParams.get('demo') === '1') {
        const demo = await loadDemo();
        const samples = demo.topics?.[0]?.samples || [];
        const hit = samples.find((s) => s.submission.trim() === text);
        await sleep(800);
        if (!hit) {
          return sendJSON(res, 400, {
            error: 'Demo mode only knows the sample opinions above. Pick one of those, or attach your own GEMINI_API_KEY in Settings > Secrets to judge anything.',
          });
        }
        return sendJSON(res, hit.status || 200, hit.response);
      }

      const result = await judgeIt(await loadConfig(), text);
      return sendJSON(res, 200, result);
    } catch (err) {
      // The full detail goes in the terminal for whoever is running the
      // server. The page gets a plain sentence.
      console.error(err);
      return sendJSON(res, 500, { error: err.message });
    }
  }

  const page = PUBLIC_FILES[reqPath];
  if (req.method === 'GET' && page) {
    return send(res, 200, page.type, await readFile(path.join(ROOT_DIR, page.file)));
  }

  // The judges' pictures. Only pictures, and only from the avatars folder:
  // the name may only use letters, numbers and dashes, so nobody can ask
  // for ../.env or any other file by sneaking a path into the name.
  const picture = reqPath.match(/^\/avatars\/([a-z0-9-]+)\.(svg|png)$/);
  if (req.method === 'GET' && picture) {
    const type = picture[2] === 'svg' ? 'image/svg+xml' : 'image/png';
    try {
      return send(res, 200, type, await readFile(path.join(ROOT_DIR, 'avatars', `${picture[1]}.${picture[2]}`)));
    } catch {
      // No such picture. Fall through to Not found.
    }
  }

  send(res, 404, 'text/plain; charset=utf-8', 'Not found');
});

server.listen(PORT, HOST, () => {
  console.log(`The judges are ready at http://${HOST}:${PORT}`);
  if (!hasApiKey()) {
    console.log('No GEMINI_API_KEY found — running in demo replay mode using docs/demo.json.');
  }
});
