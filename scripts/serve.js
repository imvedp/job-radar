// Local server — zero dependencies, works on Node 16+.  Run: node scripts/serve.js  -> http://localhost:8787
// Keeps data fresh on its own: on start and every 3 hours it downloads the latest data published by the daily
// GitHub Action (GitHub Pages) into .cache/. If that fails and Node 18+ is available, it runs scripts/fetch.js locally.
const http = require('http'), https = require('https'), fs = require('fs'), path = require('path');
const { execFile } = require('child_process');
const ROOT = path.join(__dirname, '..'), CACHE = path.join(ROOT, '.cache');
const PORT = Number(process.env.PORT) || 8787;
const PAGES = process.env.PAGES_URL || 'https://imvedp.github.io/job-radar';
const FILES = ['jobs.json', 'feeds.json'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

const download = url => new Promise((ok, fail) => {
  https.get(url, { headers: { 'User-Agent': 'job-radar-local' }, timeout: 60000 }, r => {
    if (r.statusCode !== 200) { r.resume(); return fail(new Error(`HTTP ${r.statusCode}`)); }
    let s = ''; r.setEncoding('utf8'); r.on('data', d => s += d); r.on('end', () => ok(s));
  }).on('error', fail).on('timeout', function () { this.destroy(new Error('timeout')); });
});
const updatedOf = f => { try { return new Date(JSON.parse(fs.readFileSync(f, 'utf8')).updated || 0).getTime(); } catch { return 0; } };
// Newest of .cache/<f> and data/<f>
const best = f => { const c = path.join(CACHE, f), d = path.join(ROOT, 'data', f); return updatedOf(c) > updatedOf(d) ? c : d; };

async function refresh() {
  fs.mkdirSync(CACHE, { recursive: true });
  let gotAny = false;
  for (const f of FILES) {
    try {
      const body = await download(`${PAGES}/data/${f}?t=${Date.now()}`);
      JSON.parse(body); // validate
      fs.writeFileSync(path.join(CACHE, f), body); gotAny = true;
      console.log(`[${new Date().toLocaleString('en-IN')}] synced ${f} from GitHub Pages`);
    } catch (e) { console.log(`GitHub Pages ${f}: ${e.message}`); }
  }
  const stale = Date.now() - updatedOf(best('jobs.json')) > 20 * 3600e3;
  if ((!gotAny || stale) && Number(process.versions.node.split('.')[0]) >= 18) {
    console.log('Running local fetch (job sites may be blocked on office networks)…');
    execFile(process.execPath, ['scripts/fetch.js'], { cwd: ROOT, timeout: 10 * 60e3 }, (err, out, errOut) => {
      console.log(out.trim()); if (err) console.log('Local fetch failed:', (errOut || err.message).slice(0, 500));
    });
  }
}

http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  const name = path.basename(p);
  let file = p.startsWith('/data/') && FILES.includes(name) ? best(name) : path.join(ROOT, path.normalize(p));
  if (!file.startsWith(ROOT) || file.includes(`${path.sep}.git`)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(buf);
  });
}).listen(PORT, '127.0.0.1', () => console.log(`Job Radar running at http://localhost:${PORT}`));

refresh();
setInterval(refresh, 3 * 3600e3);
