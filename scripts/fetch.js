// Daily fetcher — Node 18+, zero dependencies, zero cost (free public APIs + RSS, no keys).
// Writes data/jobs.json (job posts + hiring news) and data/feeds.json (AI blogs, career and property news).
const fs = require('fs');
const { ROLES } = require('../roles.js');
const JOBS_OUT = 'data/jobs.json';
const FEEDS_OUT = 'data/feeds.json';
const KEEP_DAYS = 100; // enough for the "last 3 months" filter

// ---- Edit your profile here ----
// A remote post is kept when its title/tags hit one of these (classification for the UI happens in index.html).
const SKILLS = ['react', 'react native', 'javascript', 'node', 'nodejs', 'typescript', 'frontend', 'front-end', 'front end',
  'mobile', 'ios', 'android', 'full stack', 'fullstack', 'engineering manager', 'tech lead', 'ai', 'llm', 'genai',
  'gen ai', 'generative', 'machine learning', 'ml', 'nlp', 'chatgpt', 'openai', 'claude', 'prompt', 'prompt engineer',
  'prompt engineering', 'rag', 'mcp', 'agentic', 'next.js', 'nextjs', 'staff engineer', 'principal engineer', 'ai trainer', 'rlhf', 'data annotation', 'python', 'cloud', 'devops', 'azure', 'aws',
  'tech support', 'technical support', 'it support', 'helpdesk', 'help desk', 'service desk', 'desktop support',
  'support engineer', 'application support', 'customer support', 'customer success', 'qa', 'test automation',
  'weekend', 'part-time', 'part time', 'freelance', 'contract', 'work from home', 'wfh',
  // MBA Finance, BPO, writing
  'finance', 'financial analyst', 'fp&a', 'accounting', 'accountant', 'credit analyst', 'equity research', 'investment analyst',
  'bpo', 'call center', 'customer service', 'chat support', 'email support', 'non voice', 'virtual assistant', 'data entry',
  'content writer', 'copywriter', 'technical writer', 'writer', 'email marketing'];

// Government / bank / PSU — Google News RSS (free, no key)
const GOVT = [
  'lateral entry recruitment', 'SBI specialist officer recruitment', 'bank IT officer recruitment',
  'RBI recruitment IT specialist', 'NIC scientist recruitment', 'C-DAC recruitment', 'NIELIT recruitment',
  'BPSC TRE computer teacher', 'KVS PGT computer science', 'PSU recruitment experienced IT manager',
  'ISRO DRDO recruitment computer science', 'Digital India Corporation recruitment', 'NHAI IT consultant recruitment',
];
// Hiring / market news
const MNC = ['AI engineer hiring India', 'TCS Accenture Infosys new AI roles', 'engineering manager hiring India',
  'React Native developer hiring India', 'GCC India hiring frontend', 'prompt engineer hiring', 'AI trainer jobs remote',
  'remote tech support jobs India', 'work from home IT jobs India', 'weekend part time remote jobs India',
  'global companies hiring remote India', 'AI jobs salary India', 'MBA finance jobs hiring India',
  'BPO hiring work from home India', 'content writer jobs work from home India', 'part time jobs work from home India'];

// Non-job feeds -> data/feeds.json  [group, query or {rss}]
const FEEDS = [
  // AI docs / blogs / research — keep you current
  ['ai-blog', { rss: 'https://openai.com/news/rss.xml', source: 'OpenAI' }],
  ['ai-blog', { rss: 'https://blog.google/technology/ai/rss/', source: 'Google AI' }],
  ['ai-blog', { rss: 'https://huggingface.co/blog/feed.xml', source: 'Hugging Face' }],
  ['ai-blog', { rss: 'https://blogs.microsoft.com/ai/feed/', source: 'Microsoft AI' }],
  ['ai-blog', 'Anthropic Claude'], ['ai-blog', 'AI agents developers'], ['ai-blog', 'new AI model launch'],
  // Career safety signals
  ['career', 'IT layoffs India'], ['career', 'skills in demand tech jobs'], ['career', 'AI replacing jobs IT India'],
  ['career', 'IT hiring trends India'], ['career', 'remote work policy India IT'],
  // Property — Delhi
  ['delhi', 'DDA housing scheme'], ['delhi', 'Delhi master plan 2041'], ['delhi', 'DDA land pooling'],
  ['delhi', 'DDA commercial property auction'],
  // Property — NCR
  ['ncr', 'Greater Faridabad property'], ['ncr', 'Faridabad property rates'], ['ncr', 'Ghaziabad property GDA scheme'],
  ['ncr', 'Noida authority plot scheme'], ['ncr', 'YEIDA plot scheme'], ['ncr', 'Jewar airport property'],
  ['ncr', 'HSVP plot scheme'], ['ncr', 'Dwarka Expressway property'], ['ncr', 'Bhutani Infra'],
  ['ncr', 'Noida commercial property'], ['ncr', 'Delhi NCR property prices'], ['ncr', 'circle rate Noida Ghaziabad Faridabad'],
  // Property — govt schemes / auctions
  ['scheme', 'PMAY urban 2.0'], ['scheme', 'housing scheme lottery Delhi NCR'], ['scheme', 'bank e-auction property'],
  ['scheme', 'UP Awas Vikas Parishad scheme'],
  // Property — Bihar
  ['bihar', 'Patna property'], ['bihar', 'Rajgir land'], ['bihar', 'Nalanda land'], ['bihar', 'Nawada land'],
  ['bihar', 'Bihar land survey registry'], ['bihar', 'Bihar agricultural land'],
  // Property — Vrindavan
  ['vrindavan', 'Vrindavan property'], ['vrindavan', 'Banke Bihari corridor'], ['vrindavan', 'Mathura Vrindavan development'],
];

const gnews = (q, d = 30) => `https://news.google.com/rss/search?q=${encodeURIComponent(q + ` when:${d}d`)}&hl=en-IN&gl=IN&ceid=IN:en`;
const clean = s => (s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, '')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#039;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
const tag = (x, t) => clean((x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)) || [])[1]);
const atomLink = x => (x.match(/<link[^>]*href="([^"]+)"/) || [])[1];
const get = url => fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (job-radar; personal use)' }, signal: AbortSignal.timeout(30000) });
const iso = v => { if (v == null || v === '') return new Date().toISOString();
  const n = Number(v); const d = Number.isFinite(n) ? new Date(n < 1e12 ? n * 1000 : n) : new Date(v);
  return isNaN(d) ? new Date().toISOString() : d.toISOString(); };
const arr = v => Array.isArray(v) ? v.map(String) : typeof v === 'string' && v ? v.split(',').map(s => s.trim()) : [];
const money = (min, max, cur = '') => (min || max) ? `${cur ? cur + ' ' : ''}${[min, max].filter(Boolean).map(Number).map(n => n.toLocaleString(cur === 'INR' ? 'en-IN' : 'en-US')).join('–')}` : '';
const COUNTS = {};
const count = (src, n) => { COUNTS[src] = (COUNTS[src] || 0) + n; };

async function rssItems(url, extra) {
  const xml = await (await get(url)).text();
  const blocks = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g), ...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(m => m[1]);
  return blocks.map(it => ({
    title: tag(it, 'title'), link: tag(it, 'link') || atomLink(it), source: tag(it, 'source') || extra.source || 'News',
    date: iso(tag(it, 'pubDate') || tag(it, 'published') || tag(it, 'updated')), ...extra,
  }));
}
async function rss(q, category, extra = {}) {
  try { const r = await rssItems(gnews(q), { category, query: q, ...extra }); count('GoogleNews', r.length); return r; }
  catch (e) { console.error('RSS fail:', q, e.message); return []; }
}
async function api(name, url, map) {
  try { const r = map(await (await get(url)).json()).filter(j => j.title && j.link).map(j => ({ ...j, source: name, category: 'remote' }));
    count(name, r.length); return r; }
  catch (e) { console.error(`API fail (${name}):`, e.message); count(name, 0); return []; }
}

// ---- Free remote-job APIs (all worldwide-remote boards; location kept so the UI can show "India OK") ----
const SOURCES = [
  api('Remotive', 'https://remotive.com/api/remote-jobs?limit=1500', d => (d.jobs || []).map(j => ({
    title: j.title, company: j.company_name, link: j.url, date: iso(j.publication_date), tags: [...arr(j.tags), j.category].filter(Boolean),
    loc: j.candidate_required_location || '', type: j.job_type || '', salary: j.salary || '' }))),
  api('RemoteOK', 'https://remoteok.com/api', d => (Array.isArray(d) ? d : []).filter(j => j.position).map(j => ({
    title: j.position, company: j.company, link: j.url || j.apply_url, date: iso(j.date || j.epoch), tags: [], // RemoteOK tags are unreliable (every category on every post)
    loc: j.location || 'Worldwide', type: '', salary: money(j.salary_min, j.salary_max, 'USD') }))),
  api('Arbeitnow', 'https://www.arbeitnow.com/api/job-board-api', d => (d.data || []).filter(j => j.remote).map(j => ({
    title: j.title, company: j.company_name, link: j.url, date: iso(j.created_at), tags: arr(j.tags),
    loc: j.location || '', type: arr(j.job_types).join(', '), salary: '' }))),
  ...[0, 20, 40, 60, 80].map(off => api('Himalayas', `https://himalayas.app/jobs/api?limit=20&offset=${off}`, d => (d.jobs || []).map(j => ({
    title: j.title, company: j.companyName, link: j.applicationLink || j.guid, date: iso(j.pubDate), tags: arr(j.categories),
    loc: arr(j.locationRestrictions).join(', ') || 'Worldwide', type: j.employmentType || '',
    salary: money(j.minSalary, j.maxSalary, j.currency) })))),
  ...['', '&tag=ai', '&tag=support', '&tag=react'].map(q => api('Jobicy', `https://jobicy.com/api/v2/remote-jobs?count=50${q}`, d => (d.jobs || []).map(j => ({
    title: j.jobTitle, company: j.companyName, link: j.url, date: iso(j.pubDate), tags: [...arr(j.jobIndustry), j.jobLevel].filter(Boolean),
    loc: j.jobGeo || '', type: arr(j.jobType).join(', '), salary: money(j.annualSalaryMin, j.annualSalaryMax, j.salaryCurrency) })))),
  api('WorkingNomads', 'https://www.workingnomads.com/api/exposed_jobs/', d => (Array.isArray(d) ? d : []).map(j => ({
    title: j.title, company: j.company_name, link: j.url, date: iso(j.pub_date), tags: [...arr(j.tags), j.category_name].filter(Boolean),
    loc: j.location || '', type: '', salary: '' }))),
  ...['remote-jobs', 'categories/remote-customer-support-jobs', 'categories/remote-programming-jobs', 'categories/remote-full-stack-programming-jobs']
    .map(p => (async () => {
      try {
        const r = (await rssItems(`https://weworkremotely.com/${p}.rss`, {})).map(j => {
          const [company, ...rest] = j.title.split(': ');
          return { title: rest.join(': ') || j.title, company: rest.length ? company : '', link: j.link, date: j.date,
            tags: [], loc: 'See post', type: '', salary: '', source: 'WeWorkRemotely', category: 'remote' };
        });
        count('WeWorkRemotely', r.length); return r;
      } catch (e) { console.error('WWR fail:', p, e.message); return []; }
    })()),
];

// ---- India jobs, PAN India (free API keys; skipped when the key is not set) ----
// Adzuna: free key at developer.adzuna.com -> GitHub secrets ADZUNA_APP_ID, ADZUNA_APP_KEY
// Jooble: free key at jooble.org/api/about    -> GitHub secret JOOBLE_KEY
const { ADZUNA_APP_ID, ADZUNA_APP_KEY, JOOBLE_KEY } = process.env;
const india = (name, j) => ({ ...j, source: name, category: 'india', title: clean(j.title), company: clean(j.company), loc: clean(j.loc) || 'India' });
async function adzuna(role) {
  const u = `https://api.adzuna.com/v1/api/jobs/in/search/1?app_id=${ADZUNA_APP_ID}&app_key=${ADZUNA_APP_KEY}&results_per_page=50`
    + `&what=${encodeURIComponent(role.q)}&max_days_old=30&sort_by=date&content-type=application/json`;
  try {
    const d = await (await get(u)).json();
    const r = (d.results || []).map(j => india('Adzuna', { title: j.title, company: j.company?.display_name, link: j.redirect_url,
      date: iso(j.created), loc: j.location?.display_name, type: [j.contract_time, j.contract_type].filter(Boolean).join(', ').replace(/_/g, ' '),
      salary: money(Math.round(j.salary_min || 0), Math.round(j.salary_max || 0), 'INR'), tags: [j.category?.label].filter(Boolean), role: role.id }));
    count('Adzuna', r.length); return r;
  } catch (e) { console.error('Adzuna fail:', role.q, e.message); return []; }
}
async function jooble(role) {
  try {
    const call = host => fetch(`https://${host}/api/${JOOBLE_KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keywords: role.q, location: 'India' }), signal: AbortSignal.timeout(30000) }).then(r => r.json());
    let d = await call('jooble.org').catch(() => ({}));
    if (!(d.jobs || []).length) d = await call('in.jooble.org'); // keys can be country-specific
    const r = (d.jobs || []).map(j => india('Jooble', { title: j.title, company: j.company, link: j.link, date: iso(j.updated),
      loc: j.location, type: j.type || '', salary: j.salary || '', tags: [], role: role.id }));
    count('Jooble', r.length); return r;
  } catch (e) { console.error('Jooble fail:', role.q, e.message); return []; }
}
// ---- Company career pages: Greenhouse / Lever / Ashby public job boards (no key, free) ----
// Keeps India-located posts (and remote ones) that match your skills. A wrong / moved board name just returns 0.
const CITY = /india|bengaluru|bangalore|pune|delhi|noida|gurgaon|gurugram|hyderabad|chennai|mumbai|ncr/i;
const CAREERS = {
  greenhouse: ['anthropic', 'stripe', 'databricks', 'postman', 'rubrik', 'twilio', 'okta', 'gitlab', 'cloudflare', 'mongodb',
    'elastic', 'confluent', 'coinbase', 'airbnb', 'figma', 'dropbox', 'samsara', 'phonepe', 'groww'],
  lever: ['spotify', 'cred', 'meesho', 'plaid', 'zeta'],
  ashby: ['openai', 'notion', 'linear', 'cohere', 'perplexity', 'ramp', 'sarvam'],
};
const CO = s => s.replace(/(^|-)([a-z])/g, (m, a, b) => (a ? ' ' : '') + b.toUpperCase());
async function board(kind, co) {
  const u = { greenhouse: `https://boards-api.greenhouse.io/v1/boards/${co}/jobs`, lever: `https://api.lever.co/v0/postings/${co}?mode=json`,
    ashby: `https://api.ashbyhq.com/posting-api/job-board/${co}` }[kind];
  try {
    const d = await (await get(u)).json();
    const list = kind === 'greenhouse' ? (d.jobs || []).map(j => ({ title: j.title, link: j.absolute_url, date: iso(j.first_published || j.updated_at), loc: j.location?.name || '' }))
      : kind === 'lever' ? (Array.isArray(d) ? d : []).map(j => ({ title: j.text, link: j.hostedUrl, date: iso(j.createdAt),
        loc: [j.categories?.location, ...(j.categories?.allLocations || [])].filter(Boolean).join(', '), type: j.categories?.commitment || '', remote: j.workplaceType === 'remote' }))
      : (d.jobs || []).filter(j => j.isListed !== false).map(j => ({ title: j.title, link: j.jobUrl, date: iso(j.publishedAt),
        loc: [j.location, ...(j.secondaryLocations || []).map(x => x.location)].filter(Boolean).join(', '), type: j.employmentType || '', remote: !!j.isRemote }));
    const r = list.filter(j => j.title && j.link).map(j => {
      const inIndia = CITY.test(j.loc), remote = j.remote || /remote|anywhere/i.test(j.loc);
      return inIndia || remote ? { title: j.title, company: CO(co), link: j.link, date: j.date, loc: j.loc || 'See post', type: j.type || '',
        salary: '', tags: [], source: `${CO(kind)} careers`, category: inIndia ? 'india' : 'remote', careers: true } : null;
    }).filter(Boolean);
    count(`${CO(kind)} careers`, r.length); return r;
  } catch (e) { console.error(`Careers fail (${kind}/${co}):`, e.message); return []; }
}
const CAREER_JOBS = Object.entries(CAREERS).flatMap(([k, cos]) => cos.map(co => board(k, co)));

const INDIA = [
  ...(ADZUNA_APP_ID && ADZUNA_APP_KEY ? ROLES.map(adzuna) : []),
  ...(JOOBLE_KEY ? ROLES.map(jooble) : []),
];
if (!INDIA.length) console.log('India job APIs skipped: add ADZUNA_APP_ID/ADZUNA_APP_KEY and/or JOOBLE_KEY secrets (free).');

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const matches = t => SKILLS.filter(s => new RegExp(`\\b${esc(s)}\\b`, 'i').test(t));

const keyOf = j => `${j.title} ${j.company || ''}`.toLowerCase().replace(/[—–-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100);
function merge(file, key, fresh) {
  const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8'))[key] || [] : [];
  const cutoff = Date.now() - KEEP_DAYS * 864e5, now = new Date().toISOString(), seen = new Map();
  for (const j of [...fresh, ...old]) { // fresh first so updated fields win
    const k = keyOf(j);
    if (new Date(j.date) > cutoff && !seen.has(k)) seen.set(k, { ...j, firstSeen: j.firstSeen || now });
  }
  // keep the earliest firstSeen for items seen before
  for (const j of old) { const k = keyOf(j); if (seen.has(k) && j.firstSeen) seen.get(k).firstSeen = j.firstSeen; }
  const items = [...seen.values()].sort((a, b) => new Date(b.date) - new Date(a.date));
  fs.writeFileSync(file, JSON.stringify({ updated: now, sources: COUNTS, [key]: items }));
  return items.length;
}

(async () => {
  const [jobBatches, feedBatches] = await Promise.all([
    Promise.all([...GOVT.map(q => rss(q, 'govt')), ...MNC.map(q => rss(q, 'mnc')), ...SOURCES, ...CAREER_JOBS, ...INDIA]),
    Promise.all(FEEDS.map(([group, q]) => typeof q === 'string' ? rss(q, 'feed', { group })
      : rssItems(q.rss, { category: 'feed', group, source: q.source }).then(r => (count(q.source, r.length), r.slice(0, 30)))
        .catch(e => (console.error('Feed fail:', q.rss, e.message), [])))),
  ]);

  const fresh = jobBatches.flat()
    .filter(j => j.title && j.link)
    .map(j => ({ ...j, match: matches(`${j.title} ${(j.tags || []).join(' ')} ${j.type || ''}`) }))
    .filter(j => (j.category !== 'remote' && !j.careers) || j.match.length); // remote + company career pages: only skill matches

  const nJobs = merge(JOBS_OUT, 'jobs', fresh);
  const nFeeds = merge(FEEDS_OUT, 'items', feedBatches.flat().filter(j => j.title && j.link));
  console.log('Per source this run:', JSON.stringify(COUNTS));
  console.log(`Saved ${nJobs} jobs (${fresh.length} fetched this run), ${nFeeds} feed items`);
})();
