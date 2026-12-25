// Resume builder for the Resume tab: edit, add skills, download (PDF / Word), share, and open Gmail with a ready message.
// Data lives in this browser (localStorage "cv"). Locally (npm start) it also loads/saves the private resumes/cv.json
// and can save a real .docx version into resumes/. Nothing is ever sent to GitHub or any other server.
(function () {
  const KINDS = { text: 'Paragraph', skills: 'Skills (group: list)', entries: 'Jobs / projects', list: 'Bullet list' };
  const BLANK = {
    name: 'Your Name', headline: 'Senior Frontend Engineer | React • React Native • TypeScript • AI',
    contact: 'City, India • +91-XXXXXXXXXX • you@example.com • linkedin.com/in/you • github.com/you',
    sections: [
      { title: 'Professional Summary', kind: 'text', text: 'Two or three lines: years of experience, what you build, the impact, the roles you target.' },
      { title: 'Technical Skills', kind: 'skills', items: [{ group: 'Frontend', skills: 'React, React Native, Next.js, TypeScript' }, { group: 'AI & LLM', skills: 'GenAI, RAG, LLM, MCP, Prompt Engineering' }] },
      { title: 'Professional Experience', kind: 'entries', items: [{ head: 'Job title', sub: 'Company', date: 'Mon YYYY – Present', bullets: ['What you built, for whom, and the measurable result.'] }] },
      { title: 'Education', kind: 'list', items: ['Degree — College, University'] },
    ],
  };
  const clone = o => JSON.parse(JSON.stringify(o));
  let CV = store('cv'), saveTimer = 0;
  const $b = id => document.getElementById(id);

  // ---------- Mode switch: My resumes | Resume builder ----------
  $b('resMode').onclick = e => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    document.querySelectorAll('#resMode .pill').forEach(x => x.setAttribute('aria-pressed', x === b));
    $b('resFiles').hidden = b.dataset.m !== 'files'; $b('resBuild').hidden = b.dataset.m !== 'build';
    store('resMode', b.dataset.m);
  };
  if (store('resMode') === 'build') $b('resMode').querySelector('[data-m="build"]').click();

  // ---------- Load ----------
  async function fromFile() {
    try { const r = await fetch('resumes/cv.json', { cache: 'no-store' }); if (r.ok) return await r.json(); } catch (e) { /* not local */ }
    return null;
  }
  async function init() {
    if (!CV) CV = (await fromFile()) || clone(BLANK);
    renderForm(); renderPreview();
  }

  // ---------- Paths: data-p="sections.2.items.0.head" ----------
  const getP = p => p.split('.').reduce((o, k) => o?.[k], CV);
  function setP(p, v) { const ks = p.split('.'), last = ks.pop(); ks.reduce((o, k) => o[k], CV)[last] = v; }
  const lines = s => s.split('\n').map(x => x.trim()).filter(Boolean);

  // ---------- Form ----------
  const inp = (p, label, ph = '') => `<label class="cvf"><span>${esc(label)}</span><input data-p="${p}" value="${esc(getP(p) || '')}" placeholder="${esc(ph)}"></label>`;
  const area = (p, label, rows = 3, isLines = false) => `<label class="cvf"><span>${esc(label)}</span><textarea rows="${rows}" data-p="${p}" ${isLines ? 'data-lines="1"' : ''}>${esc(isLines ? (getP(p) || []).join('\n') : getP(p) || '')}</textarea></label>`;
  const tools = (act, i, j) => `<span class="cvtools"><button class="btn" data-act="${act}-up" data-i="${i}" ${j != null ? `data-j="${j}"` : ''} title="Move up" aria-label="Move up">↑</button><button class="btn" data-act="${act}-down" data-i="${i}" ${j != null ? `data-j="${j}"` : ''} title="Move down" aria-label="Move down">↓</button><button class="btn" data-act="${act}-del" data-i="${i}" ${j != null ? `data-j="${j}"` : ''} title="Remove" aria-label="Remove">✕</button></span>`;
  function renderForm() {
    const sec = CV.sections.map((s, i) => {
      let body = '';
      if (s.kind === 'text') body = area(`sections.${i}.text`, 'Text', 5);
      if (s.kind === 'list') body = area(`sections.${i}.items`, 'One bullet per line', 4, true);
      if (s.kind === 'skills') body = s.items.map((it, j) => `<div class="cvrow">${inp(`sections.${i}.items.${j}.group`, 'Group')}${inp(`sections.${i}.items.${j}.skills`, 'Skills, comma separated')}${tools('item', i, j)}</div>`).join('')
        + `<button class="btn" data-act="item-add" data-i="${i}">+ Add skill group</button>`;
      if (s.kind === 'entries') body = s.items.map((it, j) => `<div class="cventry"><div class="cvrow">${inp(`sections.${i}.items.${j}.head`, 'Title / role')}${tools('item', i, j)}</div>
        <div class="cvrow">${inp(`sections.${i}.items.${j}.sub`, 'Company / tech')}${inp(`sections.${i}.items.${j}.date`, 'Dates', 'May 2024 – Present')}</div>
        ${area(`sections.${i}.items.${j}.bullets`, 'Bullets — one per line', 4, true)}</div>`).join('')
        + `<button class="btn" data-act="item-add" data-i="${i}">+ Add ${/project/i.test(s.title) ? 'project' : 'entry'}</button>`;
      return `<details class="acc" open><summary>${esc(s.title)}<span class="sm">${esc(KINDS[s.kind])}</span></summary><div class="body">
        <div class="cvrow">${inp(`sections.${i}.title`, 'Section title')}${tools('sec', i)}</div>${body}</div></details>`;
    }).join('');
    $b('cvForm').innerHTML = `<details class="acc" open><summary>Header</summary><div class="body">${inp('name', 'Name')}${inp('headline', 'Headline')}${inp('contact', 'Contact line (use your personal email)')}</div></details>
      ${sec}<div class="bar"><select id="cvNewKind" aria-label="New section type">${Object.entries(KINDS).map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select>
      <button class="btn" data-act="sec-add">+ Add section</button></div>`;
    renderSkillTools();
  }
  $b('cvForm').addEventListener('input', e => {
    const p = e.target.dataset.p; if (!p) return;
    setP(p, e.target.dataset.lines ? lines(e.target.value) : e.target.value);
    if (/\.title$/.test(p)) e.target.closest('details').querySelector('summary').firstChild.textContent = e.target.value;
    changed();
  });
  $b('cvForm').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return; e.preventDefault();
    const [what, op] = b.dataset.act.split('-'), i = +b.dataset.i, j = +b.dataset.j;
    const list = what === 'sec' ? CV.sections : CV.sections[i]?.items, k = what === 'sec' ? i : j;
    if (op === 'add' && what === 'sec') { const kind = $b('cvNewKind').value;
      CV.sections.push({ title: { text: 'New section', skills: 'Skills', entries: 'Projects', list: 'Certifications' }[kind], kind, ...(kind === 'text' ? { text: '' } : { items: [] }) }); }
    else if (op === 'add') list.push(CV.sections[i].kind === 'skills' ? { group: 'New group', skills: '' } : { head: '', sub: '', date: '', bullets: [] });
    else if (op === 'del') { if (confirm('Remove this?')) list.splice(k, 1); else return; }
    else { const t = op === 'up' ? k - 1 : k + 1; if (t < 0 || t >= list.length) return; [list[k], list[t]] = [list[t], list[k]]; }
    renderForm(); changed();
  });

  // ---------- Add skills ----------
  const skillSecs = () => CV.sections.map((s, i) => [s, i]).filter(([s]) => s.kind === 'skills');
  function renderSkillTools() {
    const groups = skillSecs().flatMap(([s, i]) => s.items.map((it, j) => [`${i}.${j}`, it.group]));
    $b('cvGrp').innerHTML = groups.map(([v, g]) => `<option value="${v}">${esc(g)}</option>`).join('') || '<option value="">Add a Skills section first</option>';
    const text = JSON.stringify(CV).toLowerCase();
    const sug = (typeof MY !== 'undefined' ? MY : []).filter(s => !text.includes(s.toLowerCase()));
    $b('cvSug').innerHTML = sug.length ? 'From My skills, not on this resume yet: ' + sug.map(s => `<button class="pill" data-sk="${esc(s)}">+ ${esc(s)}</button>`).join('') : '';
  }
  const nice = s => s.length <= 4 && !/[.\s]/.test(s) ? s.toUpperCase() : s.replace(/\b\w/g, c => c.toUpperCase());
  function addSkill(name) {
    const v = $b('cvGrp').value; if (!v || !name.trim()) return;
    const [i, j] = v.split('.').map(Number), it = CV.sections[i].items[j];
    const have = it.skills.split(',').map(x => x.trim().toLowerCase());
    if (!have.includes(name.trim().toLowerCase())) it.skills = [it.skills.trim(), nice(name.trim())].filter(Boolean).join(', ');
    renderForm(); changed();
  }
  $b('cvAddSkill').onclick = () => { addSkill($b('cvSkill').value); $b('cvSkill').value = ''; };
  $b('cvSkill').onkeydown = e => { if (e.key === 'Enter') $b('cvAddSkill').click(); };
  $b('cvSug').onclick = e => { const b = e.target.closest('[data-sk]'); if (b) addSkill(b.dataset.sk); };

  // ---------- Preview / export HTML ----------
  const CSS = `.cv{font-family:Calibri,Arial,sans-serif;color:#111;font-size:10.5pt;line-height:1.35}
    .cv h1{font-size:20pt;margin:0;letter-spacing:.5px}.cv .hl{font-weight:bold;margin:2px 0}.cv .ct{color:#333;font-size:9.5pt;margin-bottom:6px}
    .cv h2{font-size:11pt;text-transform:uppercase;letter-spacing:.06em;border-bottom:1.5px solid #222;margin:12px 0 4px;padding-bottom:2px}
    .cv p{margin:2px 0}.cv ul{margin:2px 0 6px 18px;padding:0}.cv li{margin:1px 0}
    .cv .eh{display:flex;justify-content:space-between;gap:8px;font-weight:bold;margin-top:6px}.cv .eh span{font-weight:normal;white-space:nowrap}
    .cv .es{font-style:italic;color:#333}.cv .sk{margin:1px 0}`;
  function cvHtml() {
    const sec = CV.sections.map(s => {
      let b = '';
      if (s.kind === 'text') b = `<p>${esc(s.text)}</p>`;
      if (s.kind === 'list') b = `<ul>${s.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
      if (s.kind === 'skills') b = s.items.map(it => `<p class="sk"><b>${esc(it.group)}:</b> ${esc(it.skills)}</p>`).join('');
      if (s.kind === 'entries') b = s.items.map(it => `<div class="eh">${esc(it.head)}${it.date ? `<span>${esc(it.date)}</span>` : ''}</div>${it.sub ? `<div class="es">${esc(it.sub)}</div>` : ''}${it.bullets.length ? `<ul>${it.bullets.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`).join('');
      return `<h2>${esc(s.title)}</h2>${b}`;
    }).join('');
    return `<div class="cv"><h1>${esc(CV.name)}</h1><div class="hl">${esc(CV.headline)}</div><div class="ct">${esc(CV.contact)}</div>${sec}</div>`;
  }
  function cvText() {
    const out = [CV.name.toUpperCase(), CV.headline, CV.contact, ''];
    CV.sections.forEach(s => {
      out.push(s.title.toUpperCase());
      if (s.kind === 'text') out.push(s.text);
      if (s.kind === 'list') s.items.forEach(x => out.push('• ' + x));
      if (s.kind === 'skills') s.items.forEach(it => out.push(`${it.group}: ${it.skills}`));
      if (s.kind === 'entries') s.items.forEach(it => { out.push([it.head, it.sub].filter(Boolean).join(' | ') + (it.date ? ` (${it.date})` : '')); it.bullets.forEach(x => out.push('• ' + x)); });
      out.push('');
    });
    return out.join('\n');
  }
  function renderPreview() { $b('cvPrev').innerHTML = `<style>${CSS}</style>${cvHtml()}`; }
  function changed() {
    store('cv', CV); renderPreview();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      if (typeof LOCAL !== 'undefined' && LOCAL) { const r = await fetch('resumes/cv', { method: 'POST', body: JSON.stringify(CV, null, 1) }).catch(() => null); msg(r?.ok ? 'Saved (browser + private resumes/cv.json).' : 'Saved in this browser.'); }
      else msg('Saved in this browser.');
    }, 800);
  }
  const msg = t => { $b('cvMsg').textContent = t; };

  // ---------- Download / share ----------
  const ym = () => { const d = new Date(); return [`${MON[d.getMonth()]} ${d.getFullYear()}`, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`]; };
  const fileBase = () => `Resume - ${ym()[0]} - ${(CV.name || 'Resume').replace(/[^\w ]/g, '').trim().replace(/\s+/g, '_')}`;
  const docHtml = () => `<html><head><meta charset="utf-8"><title>${esc(CV.name)} — Resume</title><style>${CSS} body{margin:0}</style></head><body>${cvHtml()}</body></html>`;
  async function wordFile() {
    if (typeof LOCAL !== 'undefined' && LOCAL) {
      const r = await fetch(`resumes/save-docx?keep=0&name=${enc(CV.name || 'Resume')}&month=${ym()[1]}`, { method: 'POST', body: docHtml() }).catch(() => null);
      if (r?.ok) return new File([await r.blob()], fileBase() + '.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    }
    return new File([docHtml()], fileBase() + '.doc', { type: 'application/msword' }); // Word opens this; real .docx needs the local server
  }
  const saveBlob = f => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  $b('cvPdf').onclick = () => {
    const t = document.title; document.title = fileBase(); document.body.classList.add('pcv');
    window.print(); document.body.classList.remove('pcv'); document.title = t;
  };
  $b('cvWord').onclick = async () => { const f = await wordFile(); saveBlob(f); msg(`Downloaded ${f.name}`); };
  $b('cvTxt').onclick = async () => { await navigator.clipboard.writeText(cvText()); msg('Copied as plain text — paste into Naukri / LinkedIn / portal forms.'); };
  $b('cvVersion').onclick = async () => {
    if (typeof LOCAL === 'undefined' || !LOCAL) { msg('Saving versions needs the local app (npm start). Online: use Download Word, then upload it under My resumes.'); return; }
    const r = await fetch(`resumes/save-docx?name=${enc((CV.name || 'Resume').replace(/\s+/g, '_') + '_Resume')}&month=${ym()[1]}`, { method: 'POST', body: docHtml() });
    if (!r.ok) { msg(await r.text()); return; }
    const d = await r.json(); await loadResumes(); msg(`Saved "${d.file}" — it is now in the My resumes list.`);
  };
  $b('cvShare').onclick = async () => {
    const f = await wordFile();
    if (navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f], title: `${CV.name} — Resume`, text: $b('cvBody').value }); msg('Shared.'); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    saveBlob(f); msg(`This browser can't share files directly, so ${f.name} was downloaded — attach it in Gmail / WhatsApp.`);
  };

  // ---------- Gmail ----------
  function mailDefaults() {
    if (!$b('cvSubj').value) $b('cvSubj').value = `Application: ${CV.headline.split('|')[0].trim()} — ${CV.name}`;
    if (!$b('cvBody').value) $b('cvBody').value = `Hi,\n\nI'm ${CV.name}, ${CV.headline.split('|')[0].trim()}. Please find my resume attached for the role.\n\n` +
      `Highlights:\n• ${(CV.sections.find(s => s.kind === 'text')?.text || '').split('. ').slice(0, 2).join('. ')}\n\nI'd be glad to talk at a time that suits you.\n\nThanks,\n${CV.name}\n${CV.contact.split('•').slice(1, 3).join(' •').trim()}`;
  }
  $b('cvGmail').onclick = () => {
    mailDefaults();
    const u = `https://mail.google.com/mail/?view=cm&fs=1&to=${enc($b('cvTo').value)}&su=${enc($b('cvSubj').value)}&body=${enc($b('cvBody').value)}`;
    window.open(u, '_blank', 'noopener'); msg('Gmail opened with your message. Attach the resume there: Download Word / PDF first, then drag the file into the email.');
  };
  $b('cvMailto').onclick = () => { mailDefaults(); location.href = `mailto:${enc($b('cvTo').value)}?subject=${enc($b('cvSubj').value)}&body=${enc($b('cvBody').value)}`; };

  // ---------- Import / export / reset ----------
  $b('cvExport').onclick = () => saveBlob(new File([JSON.stringify(CV, null, 1)], 'resume-data.json', { type: 'application/json' }));
  $b('cvImport').onchange = async e => { const f = e.target.files[0]; if (!f) return;
    try { const d = JSON.parse(await f.text()); if (!d.sections) throw 0; CV = d; renderForm(); changed(); msg('Imported.'); } catch (x) { msg('That file is not resume data exported from here.'); }
    e.target.value = ''; };
  $b('cvReset').onclick = async () => { if (!confirm('Replace the builder content with your saved resume file (or a blank template)?')) return;
    CV = (await fromFile()) || clone(BLANK); renderForm(); changed(); };

  init();
})();
