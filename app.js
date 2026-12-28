'use strict';
const NOTES = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
const BUNDLE = 100;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('takacount-' + k)) ?? d; } catch { return d; } };
const put = (k, v) => { try { localStorage.setItem('takacount-' + k, JSON.stringify(v)); return true; } catch { return false; } };
const bn = n => Number(n).toLocaleString('bn-BD');
const pad = n => String(n).padStart(2, '0');
const now = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const nice = s => new Date(s).toLocaleString('bn-BD', { dateStyle: 'medium', timeStyle: 'short' });
// বাংলা সংখ্যা টাইপ করলেও চলবে
const num = s => Number(String(s).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/\D/g, '').slice(0, 6));

let records = load('records', []);
let lang = load('lang', 'bn');
// cur: চলমান হিসাব। counts[নোট] = {n: নোট, b: বান্ডিল, u: কোন ঘরটি দেখা যাচ্ছে}
let cur = load('draft', null);
let dateTouched = !!cur?.id;
function blank() { dateTouched = false; return { id: '', desc: '', date: now(), counts: {} }; }
if (!cur) cur = blank();

const pieces = c => (c?.n || 0) + (c?.b || 0) * BUNDLE;
const totalOf = r => NOTES.reduce((s, v) => s + v * pieces(r.counts[v]), 0);
const piecesOf = r => NOTES.reduce((s, v) => s + pieces(r.counts[v]), 0);

function drawRows() {
  $('rows').innerHTML = NOTES.map(v => {
    const c = cur.counts[v] || {}, u = c.u || 'n';
    return `<div class="row" data-v="${v}"><b>৳${bn(v)}</b>
      <select aria-label="${v} টাকার একক"><option value="n"${u === 'n' ? ' selected' : ''}>নোট</option><option value="b"${u === 'b' ? ' selected' : ''}>বান্ডিল</option></select>
      <div class="step"><button type="button" data-d="-1" aria-label="${v} টাকা এক কমান">−</button><input inputmode="numeric" aria-label="${v} টাকার পরিমাণ" placeholder="0" value="${c[u] || ''}"><button type="button" data-d="1" aria-label="${v} টাকা এক বাড়ান">+</button></div>
      <span class="amt"></span><span class="mix" hidden></span></div>`;
  }).join('');
}
// ৫০ টাকা ও তার নিচের ঘর লুকানো থাকে; হিসাব থাকলে সেই ঘর সবসময় দেখা যায়
let showSmall = load('small', false);
function visibility() {
  for (const row of $('rows').children) {
    const v = +row.dataset.v;
    row.hidden = v <= 50 && !showSmall && !pieces(cur.counts[v]) && !row.contains(document.activeElement);
  }
  $('more').textContent = showSmall ? '▲ ছোট নোট লুকান' : '▼ ৫০ থেকে ১ টাকার ঘর দেখুন';
}
function calc() {
  for (const row of $('rows').children) {
    const v = +row.dataset.v, c = cur.counts[v], p = pieces(c);
    row.querySelector('.amt').textContent = p ? '৳' + bn(v * p) : '—';
    const mix = row.querySelector('.mix');
    mix.hidden = !c?.b;
    mix.textContent = c?.b ? `${bn(c.b)} বান্ডিল${c.n ? ' + ' + bn(c.n) + ' নোট' : ''} = মোট ${bn(p)}টি নোট` : '';
  }
  const t = totalOf(cur);
  $('total').textContent = '৳ ' + bn(t);
  $('words').textContent = inWords(t, lang);
  $('notes').textContent = bn(piecesOf(cur)) + 'টি নোট';
  $('lang').textContent = lang === 'bn' ? 'English এ দেখুন' : 'বাংলায় দেখুন';
  $('save').textContent = cur.id ? '💾 আপডেট' : '💾 সেভ';
  visibility();
  put('draft', cur);
}
function show() { $('desc').value = cur.desc; $('date').value = cur.date; drawRows(); calc(); }

$('rows').oninput = e => {
  const row = e.target.closest('.row'), v = row.dataset.v;
  const c = cur.counts[v] ||= { n: 0, b: 0, u: 'n' };
  const input = row.querySelector('input');
  if (e.target.tagName === 'SELECT') { c.u = e.target.value; input.value = c[c.u] || ''; }
  else { c[c.u] = num(input.value); input.value = input.value === '' ? '' : c[c.u]; }
  calc();
};
$('rows').onclick = e => {
  const b = e.target.closest('[data-d]'); if (!b) return;
  const row = b.closest('.row'), v = row.dataset.v;
  const c = cur.counts[v] ||= { n: 0, b: 0, u: 'n' };
  c[c.u] = Math.min(999999, Math.max(0, (c[c.u] || 0) + Number(b.dataset.d)));
  row.querySelector('input').value = c[c.u] || '';
  calc();
};
$('more').onclick = () => { showSmall = !showSmall; put('small', showSmall); document.activeElement.blur(); visibility(); };
$('rows').onkeydown = e => {
  if (e.key !== 'Enter') return;
  const all = [...$('rows').querySelectorAll('.row:not([hidden]) input')];
  all[all.indexOf(e.target) + 1]?.focus();
};
$('desc').oninput = () => { cur.desc = $('desc').value; calc(); };
$('date').oninput = () => { cur.date = $('date').value; dateTouched = true; calc(); };
$('lang').onclick = () => { lang = lang === 'bn' ? 'en' : 'bn'; put('lang', lang); calc(); };
$('new').onclick = () => {
  if (!cur.id && totalOf(cur) && !confirm('সেভ না করা হিসাবটি মুছে নতুন শুরু করবেন?')) return;
  cur = blank(); show();
};
$('save').onclick = () => {
  if (!totalOf(cur)) return alert('আগে নোটের পরিমাণ লিখুন');
  if (!dateTouched || !cur.date) cur.date = now();
  cur.id ||= Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  dateTouched = true;
  const rec = { ...JSON.parse(JSON.stringify(cur)), deleted: false, updated: Date.now(), dirty: true };
  const i = records.findIndex(r => r.id === rec.id);
  i < 0 ? records.push(rec) : records[i] = rec;
  if (!put('records', records)) return alert('সেভ হয়নি! ব্রাউজারের জায়গা বা প্রাইভেট মোড দেখুন');
  show(); list(); sync();
  status('✅ সেভ হয়েছে' + (load('url', '') ? '' : ' (শুধু এই ফোনে; ⚙️ থেকে শিট যুক্ত করুন)'));
};

function list() {
  const q = $('search').value.trim().toLowerCase();
  const items = records.filter(r => !r.deleted && (r.desc + ' ' + r.date + ' ' + nice(r.date)).toLowerCase().includes(q))
    .sort((a, b) => b.date.localeCompare(a.date));
  $('list').innerHTML = items.map(r => `<div class="rec" data-id="${esc(r.id)}"><div><b>৳${bn(totalOf(r))}</b> ${esc(r.desc)}<div class="muted">${nice(r.date)}${r.dirty ? ' · ⏳' : ''}</div></div>
    <button data-a="open" title="খুলুন / পরিবর্তন">✏️</button><button data-a="del" title="মুছুন">🗑️</button></div>`).join('') || '<p class="muted">এখনো কিছু নেই</p>';
}
$('search').oninput = list;
$('list').onclick = e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const r = records.find(x => x.id === b.closest('.rec').dataset.id);
  if (b.dataset.a === 'open') {
    cur = JSON.parse(JSON.stringify({ id: r.id, desc: r.desc, date: r.date, counts: r.counts }));
    dateTouched = true; show(); scrollTo({ top: 0, behavior: 'smooth' });
  } else if (confirm('এই হিসাবটি মুছবেন?')) {
    Object.assign(r, { deleted: true, dirty: true, updated: Date.now() });
    put('records', records);
    if (cur.id === r.id) { cur = blank(); show(); }
    list(); sync();
  }
};

/* গুগল শিট সিংক */
const status = t => $('sync').textContent = t;
let busy = false, again = false;
async function api(url, body) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  const j = await res.json();
  if (!j.ok) throw new Error(j.error);
  return j;
}
async function sync() {
  const url = load('url', '');
  if (!url) return status('☁️ গুগল শিট যুক্ত করা হয়নি (⚙️)');
  if (busy) { again = true; return; }
  busy = true; status('🔄 সিংক হচ্ছে…');
  try {
    const sent = records.filter(r => r.dirty).map(r => ({ ...r, total: totalOf(r), words: inWords(totalOf(r), 'bn'), pieces: Object.fromEntries(NOTES.map(v => [v, pieces(r.counts[v])])) }));
    const j = await api(url, { records: sent });
    for (const s of sent) { const r = records.find(x => x.id === s.id); if (r && r.updated === s.updated) r.dirty = false; }
    for (const s of j.records) {
      const i = records.findIndex(r => r.id === s.id);
      if (i < 0) records.push(s);
      else if (!records[i].dirty && s.updated >= records[i].updated) records[i] = s;
    }
    put('records', records); list();
    status('✅ গুগল শিটের সাথে সিংক হয়েছে: ' + nice(new Date()));
  } catch (err) {
    status('⚠️ সিংক বাকি: ' + (err instanceof TypeError || err instanceof SyntaxError ? 'ইন্টারনেট বা লিংক পরীক্ষা করুন' : err.message));
  }
  busy = false;
  if (again) { again = false; sync(); }
}
addEventListener('online', sync);
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });

/* স্লিপ: কপি, শেয়ার, প্রিন্ট */
const used = () => NOTES.filter(v => pieces(cur.counts[v]));
const slipText = () => [cur.desc, nice(cur.date || now()), ...used().map(v => `৳${bn(v)} × ${bn(pieces(cur.counts[v]))} = ৳${bn(v * pieces(cur.counts[v]))}`), 'মোট: ৳' + bn(totalOf(cur)), inWords(totalOf(cur), lang)].filter(Boolean).join('\n');
const copy = (text, msg) => navigator.clipboard.writeText(text).then(() => alert(msg), () => alert('কপি করা গেল না'));
$('copy').onclick = () => copy(inWords(totalOf(cur), lang), 'কথায় টাকা কপি হয়েছে');
$('share').onclick = () => navigator.share ? navigator.share({ text: slipText() }).catch(() => {}) : copy(slipText(), 'হিসাব কপি হয়েছে');
$('print').onclick = () => print();
addEventListener('beforeprint', () => {
  $('slip').innerHTML = `<h2>টাকার হিসাব</h2><p>${esc(cur.desc)}<br>${nice(cur.date || now())}</p>
  <table><tr><th>নোট</th><th>সংখ্যা</th><th>টাকা</th></tr>${used().map(v => `<tr><td>${bn(v)}</td><td>${bn(pieces(cur.counts[v]))}</td><td>${bn(v * pieces(cur.counts[v]))}</td></tr>`).join('')}
  <tr><th>মোট</th><th>${bn(piecesOf(cur))}</th><th>${bn(totalOf(cur))}</th></tr></table><p><b>কথায়:</b> ${inWords(totalOf(cur), lang)}</p>`;
});

/* সেটিংস */
$('setBtn').onclick = () => { $('url').value = load('url', ''); $('settings').showModal(); };
$('close').onclick = () => $('settings').close();
$('code').onclick = async () => {
  try { copy(await (await fetch('apps-script/Code.gs')).text(), 'কোড কপি হয়েছে। এবার Apps Script-এ পেস্ট করুন।'); }
  catch { alert('কোড আনা গেল না'); }
};
$('connect').onclick = async () => {
  const url = $('url').value.trim(), old = load('url', '');
  if (url && !/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) return alert('লিংকটি /exec দিয়ে শেষ হতে হবে');
  if (url) try { await api(url, { records: [] }); } catch { return alert('যুক্ত করা গেল না। লিংক ও Deploy সেটিং দেখুন।'); }
  if (url && url !== old) { records.forEach(r => r.dirty = true); put('records', records); }
  put('url', url); $('settings').close(); sync();
};
$('now').onclick = () => { $('settings').close(); sync(); };
$('csv').onclick = () => {
  const q = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const rows = [['তারিখ', 'বিবরণ', 'মোট', ...NOTES], ...records.filter(r => !r.deleted).map(r => [r.date, r.desc, totalOf(r), ...NOTES.map(v => pieces(r.counts[v]))])];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' }));
  a.download = 'taka-hisab.csv'; a.click();
};

function theme(t) { document.documentElement.dataset.theme = t; $('theme').textContent = t === 'dark' ? '☀️' : '🌙'; }
theme(load('theme', matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light'));
$('theme').onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; put('theme', t); theme(t); };

show(); list(); sync();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');
