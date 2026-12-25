// Local server — zero dependencies, works on Node 16+.  Run: node scripts/serve.js  -> http://localhost:8787
// Keeps data fresh on its own: on start and every 3 hours it downloads the latest data published by the daily
// GitHub Action (GitHub Pages) into .cache/. If that fails and Node 18+ is available, it runs scripts/fetch.js locally.
const http = require('http'), https = require('https'), fs = require('fs'), path = require('path'), os = require('os');
const { execFile } = require('child_process');
const ROOT = path.join(__dirname, '..'), CACHE = path.join(ROOT, '.cache'), RESUMES = path.join(ROOT, 'resumes');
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

// ---- Resumes: private, local only (resumes/ is gitignored and never published) ----
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthYear = d => `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
function listResumes() {
  fs.mkdirSync(RESUMES, { recursive: true });
  return fs.readdirSync(RESUMES).filter(f => /\.(pdf|docx?|rtf|txt|html?)$/i.test(f)).map(f => {
    const st = fs.statSync(path.join(RESUMES, f)), m = f.match(/^Resume - ([A-Z][a-z]{2} \d{4}) - (.+)$/);
    const label = m ? m[1] : monthYear(st.mtime);
    return { file: f, label: `Resume – ${label}`, original: m ? m[2] : f, ext: path.extname(f).slice(1).toLowerCase(), at: st.mtime,
      sort: m ? new Date(`1 ${m[1]}`).getTime() : st.mtime.getTime() };
  }).sort((a, b) => b.sort - a.sort);
}
const textutil = (file, fmt, res) => execFile('/usr/bin/textutil', ['-convert', fmt, '-stdout', file], { maxBuffer: 20e6 }, (err, out) => {
  if (err) { res.writeHead(415); return res.end('Preview needs macOS textutil; download the file instead.'); }
  res.writeHead(200, { 'Content-Type': fmt === 'html' ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(out);
});
function resumes(req, res, p) {
  if (p === '/resumes/list.json') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(listResumes())); }
  if (p === '/resumes/upload' && req.method === 'POST') {
    const q = new URL(req.url, 'http://x').searchParams, [y, mo] = (q.get('month') || '').split('-').map(Number);
    const base = path.basename(q.get('name') || 'resume.pdf').replace(/[^\w .()-]/g, '_');
    if (!/\.(pdf|docx?|rtf|txt)$/i.test(base)) { res.writeHead(400); return res.end('Only PDF, DOC, DOCX, RTF or TXT'); }
    const label = y && mo ? `${MONTHS[mo - 1]} ${y}` : monthYear(new Date());
    const chunks = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > 10e6) req.destroy(); else chunks.push(c); });
    req.on('end', () => { fs.mkdirSync(RESUMES, { recursive: true });
      fs.writeFileSync(path.join(RESUMES, `Resume - ${label} - ${base}`), Buffer.concat(chunks));
      res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(listResumes())); });
    return;
  }
  // Resume builder: cv.json holds the editable resume; save-docx turns the builder's HTML into a real Word file
  const CV = path.join(RESUMES, 'cv.json');
  if (p === '/resumes/cv.json' && req.method === 'GET') {
    if (!fs.existsSync(CV)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return fs.createReadStream(CV).pipe(res);
  }
  if ((p === '/resumes/cv' || p === '/resumes/save-docx') && req.method === 'POST') {
    const chunks = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > 5e6) req.destroy(); else chunks.push(c); });
    req.on('end', () => {
      fs.mkdirSync(RESUMES, { recursive: true });
      const body = Buffer.concat(chunks).toString('utf8');
      if (p === '/resumes/cv') {
        try { JSON.parse(body); } catch (e) { res.writeHead(400); return res.end('Invalid JSON'); }
        fs.writeFileSync(CV, body); res.writeHead(200); return res.end('saved');
      }
      const q = new URL(req.url, 'http://x').searchParams, [y, mo] = (q.get('month') || '').split('-').map(Number);
      const label = y && mo ? `${MONTHS[mo - 1]} ${y}` : monthYear(new Date());
      const base = path.basename(q.get('name') || 'Resume').replace(/[^\w .()-]/g, '_').replace(/\.docx?$/i, '');
      const out = path.join(RESUMES, `Resume - ${label} - ${base}.docx`), tmp = path.join(os.tmpdir(), `jr-cv-${Date.now()}.html`);
      fs.writeFileSync(tmp, body);
      execFile('/usr/bin/textutil', ['-convert', 'docx', '-output', out, tmp], err => {
        fs.unlink(tmp, () => {});
        if (err) { res.writeHead(415); return res.end('Word export needs macOS textutil'); }
        if (q.get('keep') === '0') { const buf = fs.readFileSync(out); fs.unlinkSync(out);
          res.writeHead(200, { 'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }); return res.end(buf); }
        res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ file: path.basename(out), list: listResumes() }));
      });
    });
    return;
  }
  const m = p.match(/^\/resumes\/(view|text|file)\/(.+)$/);
  if (!m) { res.writeHead(404); return res.end(); }
  const file = path.join(RESUMES, path.basename(m[2]));
  if (!fs.existsSync(file)) { res.writeHead(404); return res.end('Not found'); }
  const ext = path.extname(file).toLowerCase();
  if (m[1] === 'view' && /\.(docx?|rtf)$/.test(ext)) return textutil(file, 'html', res);
  if (m[1] === 'text') return ext === '.txt' ? fs.createReadStream(file).pipe(res) : /\.(docx?|rtf|html?)$/.test(ext) ? textutil(file, 'txt', res) : (res.writeHead(415), res.end());
  res.writeHead(200, { 'Content-Type': ext === '.pdf' ? 'application/pdf' : 'application/octet-stream',
    ...(m[1] === 'file' ? { 'Content-Disposition': `attachment; filename="${path.basename(file).replace(/"/g, '')}"` } : {}) });
  fs.createReadStream(file).pipe(res);
}

http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.startsWith('/resumes/')) return resumes(req, res, p);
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
