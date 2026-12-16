// 小暖陪伴 — 主程式（預設繁體中文，可以切換成英文）
import * as ZH from './content.js';
import * as EN from './content-en.js';
import * as FA from './firstaid.js';
import * as GD from './guide.js';
import { aiChat, aiNews, aiStory, explainError } from './ai.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ================= 存在手機裡的資料 ================= */
const store = {
  get(k, d) { try { const v = localStorage.getItem('xn_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('xn_' + k, JSON.stringify(v)); } catch { /* 儲存空間被停用或滿了 */ } },
};
function guessEmergency() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  if (tz.startsWith('America/')) return '911';
  if (tz === 'Asia/Hong_Kong' || tz === 'Asia/Macau') return '999';
  if (tz === 'Asia/Shanghai' || tz === 'Asia/Urumqi') return '120';
  return '119';
}
const DEFAULTS = {
  lang: 'zh', callName: '', fontSize: 'large', rate: '0.9', voiceZh: 'zh-TW', autoSpeak: true,
  city: '', lat: null, lon: null, place: '', placeShort: '', tempUnit: 'C',
  quizSeconds: '10', mathLevel: 'normal', familyName: '', familyPhone: '', emergency: guessEmergency(), address: '',
  apiKey: '', model: 'claude-opus-5-5', newsPref: '',
};
let S = { ...DEFAULTS, ...store.get('settings', {}) };
const saveSettings = () => store.set('settings', S);

// 雙語：L('繁體中文', 'English')
const isEn = () => S.lang === 'en';
const L = (zh, en) => (isEn() ? en : zh);
const C = () => (isEn() ? EN : ZH);
const voiceLang = () => (isEn() ? 'en-US' : S.voiceZh || 'zh-TW');
const hi = () => (S.callName ? S.callName + L('，', ', ') : '');

// 不重複地輪流取內容
function bag(name, n) {
  const key = 'bag_' + S.lang + '_' + name;
  let b = store.get(key, []);
  if (!Array.isArray(b) || b.some((i) => i >= n)) b = [];
  if (!b.length) b = shuffle([...Array(n).keys()]);
  const i = b.pop();
  store.set(key, b);
  return i;
}
const nextJoke = () => C().JOKES[bag('joke', C().JOKES.length)];

/* ================= 日期時間 ================= */
const WEEK = '日一二三四五六';
const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const timeText = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const dateText = (d = new Date()) => (isEn()
  ? d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  : `${d.getMonth() + 1}月${d.getDate()}日 星期${WEEK[d.getDay()]}`);
const fullDate = (d = new Date()) => (isEn() ? `${dateText(d)}, ${d.getFullYear()}` : `${d.getFullYear()}年${dateText(d)}`);
const dayOfYear = (d = new Date()) => Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
function greetWord(h = new Date().getHours()) {
  if (isEn()) return h < 5 ? 'It\'s late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : h < 22 ? 'Good evening' : 'It\'s late';
  return h < 5 ? '夜深了' : h < 9 ? '早安' : h < 11 ? '上午好' : h < 13 ? '午安' : h < 18 ? '下午好' : h < 22 ? '晚上好' : '夜深了';
}
function spokenTime(d = new Date()) {
  if (isEn()) return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const h = d.getHours(), m = d.getMinutes();
  const part = h < 6 ? '凌晨' : h < 12 ? '上午' : h < 13 ? '中午' : h < 18 ? '下午' : '晚上';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${part}${h12}點${m ? (m < 10 ? '零' + m : m) + '分' : '整'}`;
}
function lunarText(d = new Date()) {
  if (isEn()) return '';
  try {
    const parts = new Intl.DateTimeFormat('zh-Hant-u-ca-chinese', { month: 'long', day: 'numeric' }).formatToParts(d);
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = Number(parts.find((p) => p.type === 'day')?.value);
    if (!month || !day || /\d/.test(month)) return '';
    const D = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    const dd = day === 10 ? '初十' : day === 20 ? '二十' : day === 30 ? '三十' : ['初', '十', '廿'][Math.floor(day / 10)] + D[day % 10];
    return `農曆${month}${dd}`;
  } catch { return ''; }
}

/* ================= 提示條 ================= */
let toastTimer;
function toast(msg, ms = 2800) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), ms);
}

/* ================= 朗讀（不需要網路） ================= */
const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
let voices = [];
const loadVoices = () => { if (synth) voices = synth.getVoices(); };
if (synth) { loadVoices(); synth.addEventListener?.('voiceschanged', loadVoices); }
const LANG_ALIASES = {
  'zh-tw': ['zh-tw', 'cmn-tw', 'zh-hant-tw', 'cmn-hant-tw'], 'zh-hk': ['zh-hk', 'yue-hk', 'yue-hant-hk', 'zh-hant-hk'],
  'zh-cn': ['zh-cn', 'cmn-cn', 'zh-hans-cn', 'cmn-hans-cn'], 'en-us': ['en-us'],
};
function pickVoice() {
  if (!voices.length) loadVoices();
  const norm = (v) => v.lang.replace(/_/g, '-').toLowerCase();
  const lang = voiceLang().toLowerCase();
  const exact = voices.filter((v) => (LANG_ALIASES[lang] || [lang]).includes(norm(v)));
  const family = lang.startsWith('en') ? /^en/ : /^(zh|cmn|yue)/;
  const pool = exact.length ? exact : voices.filter((v) => family.test(norm(v)));
  // 先挑清楚自然的聲音（iPhone 的美佳、婷婷、善怡，Android 的 Google 聲音），再挑內建的
  const good = /Meijia|美佳|Tingting|婷婷|Sinji|善怡|Samantha|Google|Siri|Enhanced|Premium|增強|優化/i;
  const odd = /Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley|Albert|Bahh|Bells|Boing|Bubbles|Jester|Organ|Trinoids|Whisper|Zarvox/i;
  return pool.find((v) => good.test(v.name) && v.localService) || pool.find((v) => good.test(v.name))
    || pool.find((v) => v.localService && !odd.test(v.name)) || pool.find((v) => !odd.test(v.name)) || pool[0] || null;
}
function speechText(t) {
  return String(t)
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\p{Extended_Pictographic}|️|‍/gu, '')
    .replace(/[*#_`>~|｜]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function chunks(t) {
  const parts = t.replace(/([。！？!?；;\n]|\. )/g, '$1\u0000').split('\u0000');
  const out = [];
  let cur = '';
  for (const p of parts) {
    if (cur && (cur + p).length > 160) { out.push(cur); cur = p; } else cur += p;
  }
  if (cur.trim()) out.push(cur);
  return out.map((s) => s.trim()).filter(Boolean);
}
let speakSeq = 0;
let currentFinish = null;
function speak(text, onend) {
  const id = ++speakSeq;
  currentFinish = null;
  stopClip();
  const t = synth ? speechText(text) : '';
  if (!synth || !t) { onend?.(); return; }
  synth.cancel();
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    if (id === speakSeq) { document.body.classList.remove('speaking'); currentFinish = null; }
    onend?.();
  };
  currentFinish = finish;
  const list = chunks(t);
  const v = pickVoice();
  document.body.classList.add('speaking');
  list.forEach((part, i) => {
    const u = new SpeechSynthesisUtterance(part);
    u.lang = v?.lang || voiceLang();
    if (v) u.voice = v;
    u.rate = Number(S.rate) || 0.9;
    if (i === list.length - 1) u.onend = () => { if (id === speakSeq) finish(); };
    u.onerror = (e) => { if (id === speakSeq && e.error !== 'interrupted' && e.error !== 'canceled') finish(); };
    synth.speak(u);
  });
  // 有的手機讀完不通知，這裡定時檢查一下
  const watch = setInterval(() => {
    if (done || id !== speakSeq) { clearInterval(watch); return; }
    if (!synth.speaking && !synth.pending) { clearInterval(watch); finish(); }
  }, 1200);
}
function stopSpeaking() {
  speakSeq++;
  synth?.cancel();
  stopClip();
  document.body.classList.remove('speaking');
  const f = currentFinish;
  currentFinish = null;
  f?.();
}
const speakIfAuto = (t, onend) => (S.autoSpeak ? speak(t, onend) : onend?.());

// 家人錄音的播放器：播錄音時先停朗讀，朗讀時先停錄音
const clipPlayer = new Audio();
clipPlayer.preload = 'auto';
let clipUrl = null;
function stopClip() {
  clipPlayer.onended = null;
  try { clipPlayer.pause(); } catch { /* 忽略 */ }
}
// 很短的靜音，第一次點螢幕時播一下，之後手機才允許自動播放家人的錄音
function silentWavUrl() {
  const n = 800, buf = new ArrayBuffer(44 + n), v = new DataView(buf);
  const w = (o, s) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  w(36, 'data'); v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}
let clipUnlocked = false;
document.addEventListener('pointerdown', () => {
  if (clipUnlocked) return;
  clipUnlocked = true;
  try { clipPlayer.src = silentWavUrl(); clipPlayer.play().catch(() => {}); } catch { /* 忽略 */ }
}, true);
// iPhone 要在第一次點螢幕時「解鎖」朗讀
let unlocked = false;
document.addEventListener('pointerdown', () => {
  if (unlocked || !synth) return;
  unlocked = true;
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch { /* 忽略 */ }
}, true);

/* ================= 聽寫（說話變文字） ================= */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
function micTip(why = '') {
  toast((why ? why + ' ' : '') + L('也可以點一下輸入框，按鍵盤上的 🎤 麥克風說話。', 'You can also tap the text box and use the 🎤 key on the keyboard.'), 6000);
}
function listen(btn, { onText, onDone } = {}) {
  if (rec) { try { rec.stop(); } catch { /* 忽略 */ } return; }
  if (!SR) { micTip(L('這個瀏覽器不能直接聽寫。', 'This browser cannot take dictation directly.')); return; }
  stopSpeaking();
  const r = new SR();
  rec = r;
  r.lang = voiceLang();
  r.interimResults = true;
  r.continuous = false;
  r.maxAlternatives = 1;
  let finalText = '', interim = '';
  const label = btn.textContent;
  btn.classList.add('listening');
  btn.textContent = L('👂 我在聽…說完再點一下', '👂 Listening… tap again when done');
  r.onresult = (e) => {
    interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const res = e.results[i];
      if (res.isFinal) finalText += res[0].transcript; else interim += res[0].transcript;
    }
    onText?.(finalText + interim);
  };
  r.onerror = (e) => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') micTip(L('需要允許使用麥克風。', 'Microphone permission is needed.'));
    else if (e.error === 'network') micTip(L('聽寫需要網路。', 'Dictation needs internet.'));
    else if (e.error === 'no-speech') toast(L('沒聽清楚，請再說一次。', 'I didn\'t catch that. Please try again.'));
    else if (e.error === 'audio-capture') micTip(L('找不到麥克風。', 'No microphone found.'));
  };
  r.onend = () => {
    if (rec === r) rec = null;
    btn.classList.remove('listening');
    btn.textContent = label;
    if (!r._aborted) onDone?.((finalText || interim).trim());
  };
  try { r.start(); } catch { rec = null; btn.classList.remove('listening'); btn.textContent = label; micTip(); }
}
function stopListening() {
  if (rec) { rec._aborted = true; try { rec.abort(); } catch { /* 忽略 */ } }
}

/* ================= 語言切換 ================= */
function applyLang() {
  const en = isEn();
  document.documentElement.lang = en ? 'en' : 'zh-Hant';
  document.title = en ? 'Xiao Nuan' : '小暖陪伴';
  $$('[data-en]').forEach((el) => {
    if (el.dataset.zh == null) el.dataset.zh = el.innerHTML;
    el.innerHTML = en ? el.dataset.en : el.dataset.zh;
  });
  $$('[data-en-ph]').forEach((el) => {
    if (el.dataset.zhPh == null) el.dataset.zhPh = el.placeholder;
    el.placeholder = en ? el.dataset.enPh : el.dataset.zhPh;
  });
  updateNet();
}
$('#langToggle').onclick = () => {
  S.lang = isEn() ? 'zh' : 'en';
  saveSettings();
  applyLang();
  route();
};

/* ================= 換頁 ================= */
const TITLES = {
  home: ['小暖陪伴', 'Xiao Nuan'], chat: ['跟小暖聊天', 'Chat'], joke: ['講笑話', 'Jokes'], quiz: ['動動腦', 'Brain games'],
  story: ['聽故事', 'Stories'], meals: ['記三餐', 'Meals'], weather: ['看天氣', 'Weather'], news: ['聽新聞', 'News'],
  music: ['聽音樂', 'Music'], settings: ['設定', 'Settings'], remind: ['提醒', 'Reminders'], sos: ['緊急求助', 'Emergency help'], voices: ['家人的聲音', 'Family voices'],
  help: ['使用說明', 'How to use'],
};
const enter = {};
let current = '';
function route() {
  const [, name = 'home', arg] = (location.hash || '#/home').split('/');
  const v = TITLES[name] ? name : 'home';
  quizStop();
  stopListening();
  stopSpeaking();
  closeSheet();
  cancelRecording();
  $('#remEdit').hidden = true;
  $$('.view').forEach((s) => (s.hidden = s.id !== 'view-' + v));
  $('#viewTitle').textContent = L(...TITLES[v]);
  $('#backBtn').hidden = v === 'home';
  current = v;
  window.scrollTo(0, 0);
  enter[v]?.(arg ? decodeURIComponent(arg) : undefined);
}
window.addEventListener('hashchange', route);
$('#backBtn').onclick = () => { location.hash = '#/home'; };
$('#stopSpeak').onclick = stopSpeaking;

/* ================= 首頁 ================= */
enter.home = () => {
  updateClock();
  const qs = C().DAILY_QUESTIONS;
  $('#dailyQText').textContent = qs[dayOfYear() % qs.length];
  drawWxMini();
  drawHomeRem();
  drawHomeVoice();
  if (navigator.onLine && (S.lat != null || S.city)) {
    const w = store.get('wx', null);
    if (!w || Date.now() - w.ts > 3600e3) fetchWeather().then(() => { if (current === 'home') drawWxMini(); }).catch(() => {});
  }
};
function updateClock() {
  const d = new Date();
  $('#greet').textContent = `${hi()}${greetWord(d.getHours())}${L('！', '!')}`;
  $('#clock').textContent = timeText(d);
  const lunar = lunarText(d);
  $('#date').textContent = dateText(d) + (lunar ? ' · ' + lunar : '');
}
setInterval(() => { if (current === 'home') updateClock(); }, 15000);
$('#dailyQ').onclick = () => { pendingBot = $('#dailyQText').textContent; location.hash = '#/chat'; };
function drawWxMini() {
  const w = store.get('wx', null);
  const el = $('#wxMini');
  if (!w) { el.textContent = ''; return; }
  const t = wxToday(w)[0];
  el.textContent = `${wmo(w.cur.code)[0]} ${wxDesc(w.cur.code)} ${deg(w.cur.t, w.unit)} · ${L('最高', 'High')} ${Math.round(t.max)}° ${L('最低', 'Low')} ${Math.round(t.min)}°`;
}

/* ================= 聊天 ================= */
let chatLog = store.get('chat', []);
let pendingBot = null;
let busy = false;
const saveChat = () => { chatLog = chatLog.slice(-80); store.set('chat', chatLog); };
const scrollDown = () => requestAnimationFrame(() => window.scrollTo(0, document.body.scrollHeight));
const MEALS = [['breakfast', '早餐', 'Breakfast', '🥣'], ['lunch', '午餐', 'Lunch', '🍱'], ['dinner', '晚餐', 'Dinner', '🍲']];
const mealName = (k) => { const m = MEALS.find((x) => x[0] === k); return L(m[1], m[2]); };

function addBubble(m) {
  const el = document.createElement('div');
  el.className = 'msg ' + m.r;
  if (m.r === 'u') el.innerHTML = `<div class="bubble">${esc(m.t)}</div>`;
  else {
    const acts = (m.act || []).map((a) => `<a href="${esc(a.h)}">${esc(a.t)}</a>`).join('');
    el.innerHTML = `<div class="who">🧡 ${L('小暖', 'Xiao Nuan')}</div><div class="bubble">${esc(m.t)}</div><div class="acts"><button class="say" type="button">${L('🔊 再聽一遍', '🔊 Hear again')}</button>${acts}</div>`;
  }
  $('#msgs').append(el);
  scrollDown();
  return el;
}
function botSay(r) {
  const m = { r: 'b', t: r.t, act: r.act, ts: Date.now() };
  chatLog.push(m);
  saveChat();
  addBubble(m);
  speakIfAuto(r.t);
}
function openingLine() {
  const h = new Date().getHours();
  if (isEn()) {
    if (h >= 5 && h < 10) return `${hi()}good morning! I'm Xiao Nuan. What did you have for breakfast?`;
    if (h >= 10 && h < 14) return `${hi()}hello! Have you had lunch yet? What did you eat?`;
    if (h >= 17 && h < 21) return `${hi()}good evening! How was dinner?`;
    return `${hi()}${greetWord(h).toLowerCase()}! I'm Xiao Nuan. How has your day been?`;
  }
  if (h >= 5 && h < 10) return `${hi()}早安！我是小暖。今天早餐吃了什麼呀？`;
  if (h >= 10 && h < 14) return `${hi()}午安！午餐吃了嗎？吃了什麼呀？`;
  if (h >= 17 && h < 21) return `${hi()}晚上好！晚餐吃得怎麼樣？`;
  return `${hi()}${greetWord(h)}！我是小暖。今天過得怎麼樣？`;
}
enter.chat = () => {
  $('#msgs').innerHTML = '';
  chatLog.slice(-60).forEach(addBubble);
  let greet = null;
  if (pendingBot) { greet = pendingBot; pendingBot = null; }
  else {
    const last = chatLog[chatLog.length - 1];
    if (!last || Date.now() - last.ts > 3 * 3600e3) greet = openingLine();
  }
  if (greet) botSay({ t: greet });
  scrollDown();
};

// 簡體、繁體、英文都認得（大陸口音聽寫出來的是簡體字）
const INTENTS = [
  // 「胸口好痛」「胸口有點悶」「心臟很不舒服」這類說法中間常夾著程度詞，也要認得；「胸口不痛了」則不算
  ['emergency', /(胸[口部]?(?:好|很|有點|有点|有些|一直|突然|非常|特別|特别|真|太|又|還|还|會|会|刺|絞|绞|悶|闷|一陣陣?|一阵阵?|的){0,2}[痛疼悶闷]|心[脏臟口](?:好|很|有點|有点|有些|一直|突然|非常|特別|特别|真|太|又|還|还|會|会|刺|絞|绞|悶|闷){0,2}(?:[痛疼悶闷]|不舒服)|喘不[上过過]?[气氣]|透不[过過]?[气氣]|呼吸困[难難]|不能呼吸|[没沒](?:法|辦法|办法)呼吸|吸不[到上进進][气氣]|摔倒|跌倒|[摔跌]了?一[跤交]|摔跤|跌跤|起不[来來]|中[风風]|[晕暈]倒|昏倒|救命|噎[到住]|哽[到住]|卡住喉[咙嚨]|口[齿齒]不清|[说說讲講][话話]不清|嘴巴?歪|半[边邊](?:身|臉|脸)|一[边邊].{0,3}[没沒]力)|chest (?:pain|hurts?|tight)|can'?t breathe|trouble breathing|short of breath|fell down|\bi fell\b(?!\s+asleep)|\bstroke\b|chok(?:e|ing)|slurred|help me/i],
  ['remind', /(提醒|[闹鬧][钟鐘]|吃[药藥]的?[时時][间間])|remind|alarm/i],
  ['voices', /(家人的[声聲]音|[录錄]音|[听聽]家人|客家[话話]|客語|客语)|recording|family voice|hakka/i],
  ['scam', /([汇匯]款|[转轉][账帳賬]|[验驗][证證]碼|[验驗][证證]码|[银銀]行卡|提款卡|中[奖獎]|公安局|警察局|法院|保[证證]金|安全[账帳]|[冻凍][结結])|wire money|gift card|verification code|bank card|you won/i],
  // 只認問小暖本身怎麼用的話；「這個藥怎麼用」不算
  ['help', /(使用[说說]明|小暖(?:要|該|该)?怎[么麼](?:用|操作)|怎[么麼](?:用|操作)小暖|(?:[这這]個|app|App|APP)怎[么麼](?:用|操作)|不[会會]用(?:小暖|[这這]個|app|App|APP)|不[会會]用[了啊呀耶呢]?[。！？!?]?$)|how (?:do i|to) use (?:this|the app|xiao nuan)|instructions|user guide|don'?t know how to use (?:this|the app|it)/i],
  ['joke', /(笑[话話]|逗我|[开開]心一下|好笑|[乐樂]一[乐樂])|joke|funny/i],
  ['story', /故事|story/i],
  ['quiz', /([考]考我|出[题題]|答[题題]|[动動][脑腦]|算[术術]|做[题題]|[谜謎]语|[谜謎]語|[脑腦]筋急[转轉][弯彎]|猜[谜謎])|quiz|riddle|puzzle|brain/i],
  ['weather', /(天[气氣]|下雨|下雪|[气氣][温溫]|[温溫]度|冷不冷|[热熱]不[热熱]|穿什[么麼])|weather|rain|snow|temperature/i],
  ['news', /(新[闻聞]|[发發]生了什[么麼]|什[么麼]大事)|\bnews\b|headlines/i],
  ['music', /([音][乐樂]|唱歌|[听聽]歌|放歌|歌曲|[戏戲]曲|京[剧劇]|越[剧劇]|[黄黃]梅[戏戲]|[评評][书書])|music|song/i],
  ['time', /([几幾][点點]|什[么麼][时時][间間]|日期|星期[几幾]|[礼禮]拜[几幾]|[几幾][号號]|[农農][历曆])|what time|what day|date today/i],
  ['meal', /(早[饭飯]|早[餐]|早[点點]|午[饭飯]|午[餐]|中[饭飯]|晚[饭飯]|晚[餐]|[夜宵]宵|宵夜|吃了|喝了)|breakfast|lunch|dinner|supper|\bate\b/i],
  ['unwell', /(不舒服|疼|痛|[难難]受|[头頭][晕暈]|生病|[发發]燒|[发發]烧|咳嗽|[没沒]力[气氣]|睡不[着著])|sick|pain|hurt|dizzy|fever|unwell/i],
  ['lonely', /(孤[单單]|寂寞|[没沒]人陪|想孩子|想你[们們]|[无無]聊|好[闷悶]|[闷悶]得慌)|lonely|bored|alone/i],
  ['thanks', /([谢謝][谢謝]|多[谢謝]|辛苦了)|thank/i],
  ['bye', /(再[见見]|拜拜|睡[觉覺]了|去睡了|晚安)|bye|good ?night/i],
  ['hello', /^((你|您)好|早安|早上好|午安|晚上好|中午好|下午好|嗨|在[吗嗎]|小暖)|^(hi|hello|hey)\b/i],
];
const detectIntent = (t) => INTENTS.find(([, re]) => re.test(t))?.[0] || null;
function familyAct() {
  const tel = (S.familyPhone || '').replace(/[^\d+]/g, '');
  return tel ? [{ t: L(`📞 打給${S.familyName || '家人'}`, `📞 Call ${S.familyName || 'family'}`), h: 'tel:' + tel }] : [];
}
function actionsFor(intent) {
  const map = {
    joke: [{ t: L('😄 再聽一個笑話', '😄 Another joke'), h: '#/joke' }], story: [{ t: L('📖 去聽故事', '📖 Stories'), h: '#/story' }],
    quiz: [{ t: L('🧠 去答題', '🧠 Brain games'), h: '#/quiz' }], weather: [{ t: L('⛅ 看天氣', '⛅ Weather'), h: '#/weather' }],
    news: [{ t: L('📰 聽更多新聞', '📰 More news'), h: '#/news' }], music: [{ t: L('🎵 去聽音樂', '🎵 Music'), h: '#/music' }],
    meal: [{ t: L('🍚 看三餐紀錄', '🍚 Meal diary'), h: '#/meals' }], unwell: familyAct(), lonely: familyAct(),
    remind: [{ t: L('⏰ 看提醒', '⏰ Reminders'), h: '#/remind' }],
    voices: [{ t: L('🎙️ 家人的聲音', '🎙️ Family voices'), h: '#/voices' }],
    help: [{ t: L('❓ 看使用說明', '❓ How to use'), h: '#/help' }],
  };
  return map[intent];
}
function maybeLogMeal(text, intent) {
  if (intent !== 'meal') return null;
  if (!/[吃喝]|\bate\b|\bhad\b|\bdrank\b/i.test(text) || /[吗嗎呢？?]|什[么麼]|[没沒]吃|[没沒]有吃|[还還][没沒]|\bnot\b|n't/i.test(text)) return null;
  let k = /早[饭飯餐点點]|早上|breakfast|morning/i.test(text) ? 'breakfast'
    : /午[饭飯餐]|中[饭飯]|中午|lunch|noon/i.test(text) ? 'lunch'
      : /晚[饭飯餐]|晚上|[夜宵]宵|dinner|supper|evening/i.test(text) ? 'dinner' : null;
  if (!k) { const h = new Date().getHours(); k = h < 10 ? 'breakfast' : h < 16 ? 'lunch' : 'dinner'; }
  setMeal(dayKey(), k, text.replace(/^(我|今天|今兒|今儿|剛才|刚才|剛剛|刚刚)+/, '').trim());
  toast(L(`已經記到今天的${mealName(k)}裡了 ✅`, `Saved under today's ${mealName(k).toLowerCase()} ✅`));
  return mealName(k);
}
function offlineReply(text, intent, meal) {
  const C_ = C();
  switch (intent) {
    case 'emergency':
      return { t: L(`${hi()}這聽起來很危險！請馬上打急救電話 ${S.emergency}，然後打電話給家人。先坐下或躺下，不要亂動。`, `${hi()}this sounds serious! Please call ${S.emergency} right away, then call your family. Sit or lie down and stay still.`), act: [{ t: L(`🚑 撥打 ${S.emergency}`, `🚑 Call ${S.emergency}`), h: 'tel:' + S.emergency }, ...familyAct(), { t: L('🆘 急救步驟', '🆘 First aid steps'), h: '#/sos' }] };
    case 'voices': return { t: L('好呀，我們去聽聽家人錄給您的話。', 'Sure, let\'s listen to what your family recorded for you.'), act: actionsFor('voices') };
    case 'remind': return { t: L('好的，我們去看看今天的提醒。吃藥、熱敷眼睛、散步，小暖都會提醒您。', 'Okay, let\'s look at today\'s reminders. I can remind you about medicine, eye compresses, walks and more.'), act: [{ t: L('⏰ 看提醒', '⏰ Reminders'), h: '#/remind' }] };
    case 'scam':
      return { t: L('要小心！凡是打電話或在網路上叫您轉帳、匯款、說驗證碼，或者說您中獎了、說家人出事要錢的，十之八九是詐騙。先把電話掛掉，跟家人商量了再說。', 'Be careful! Anyone who calls or messages asking you to transfer money, buy gift cards, read out a code, or says you won a prize or that family is in trouble and needs money is almost certainly a scammer. Hang up first and talk to your family.'), act: familyAct() };
    case 'help': return { t: L('別擔心，我們一起看看使用說明。點一個題目就會打開，還可以請我念給您聽。', 'Don\'t worry, let\'s look at the guide together. Tap a topic to open it, and I can read it to you.'), act: actionsFor('help') };
    case 'joke': return { t: L('好呀，給您講個笑話：\n', 'Sure, here\'s a joke:\n') + nextJoke(), act: actionsFor('joke') };
    case 'story': return { t: L('好呀，我們去聽故事吧！您想聽哪一個？', 'Sure, let\'s go listen to a story! Which one would you like?'), act: actionsFor('story') };
    case 'quiz': return { t: L('好呀！我們來動動腦，答對了我就講個笑話給您聽。', 'Sure! Let\'s play a brain game. Get it right and I\'ll tell you a joke.'), act: actionsFor('quiz') };
    case 'weather': {
      const w = store.get('wx', null);
      if (!w) return { t: L('我還沒查到天氣，我們去天氣那一頁看看吧。', 'I haven\'t checked the weather yet. Let\'s look on the weather page.'), act: actionsFor('weather') };
      return { t: weatherSentence(w, true) + (Date.now() - w.ts > 3 * 3600e3 ? L('（這是之前查到的天氣。）', ' (This is the weather I checked earlier.)') : ''), act: actionsFor('weather') };
    }
    case 'news': {
      const n = store.get('news', null);
      if (n?.items?.length && n.lang === S.lang) { const it = n.items[0]; return { t: L(`${n.date}的新聞裡有一條：${it.title}。${it.text}`, `From the news on ${n.date}: ${it.title}. ${it.text}`), act: actionsFor('news') }; }
      return { t: L('聽新聞需要連上網路。等有網路的時候，我們一起去聽新聞。', 'The news needs internet. When we\'re online, let\'s listen together.'), act: actionsFor('news') };
    }
    case 'music': return { t: L('好呀，我們去聽聽音樂吧！', 'Sure, let\'s listen to some music!'), act: actionsFor('music') };
    case 'time': {
      const d = new Date(); const lunar = lunarText(d);
      return { t: L(`現在是${spokenTime(d)}，今天是${fullDate(d)}${lunar ? '，' + lunar : ''}。`, `It's ${spokenTime(d)}. Today is ${fullDate(d)}.`) };
    }
    case 'meal': return { t: (meal ? L(`好的，我幫您記到今天的${meal}裡了。`, `Okay, I saved that as today's ${meal.toLowerCase()}. `) : '') + pick(C_.MEAL_REPLIES), act: actionsFor('meal') };
    case 'unwell': return { t: L(`${hi()}聽到您不舒服，我很擔心。先坐下來歇一歇，喝點溫水。如果一直不舒服，一定要告訴家人，或者去看醫生。`, `${hi()}I'm sorry you're not feeling well. Sit down, rest a little and sip some warm water. If it doesn't get better, please tell your family or see a doctor.`), act: familyAct() };
    case 'lonely': return { t: L(`${hi()}我一直在這裡陪著您呢。要不要打個電話給家人，聽聽他們的聲音？他們一定也很想您。`, `${hi()}I'm right here with you. Would you like to call your family and hear their voices? I'm sure they miss you too.`), act: [...familyAct(), { t: L('😄 聽個笑話', '😄 Hear a joke'), h: '#/joke' }] };
    case 'hello': return { t: L(`${hi()}${greetWord()}！見到您真高興。今天過得怎麼樣呀？`, `${hi()}${greetWord().toLowerCase()}! So nice to see you. How's your day going?`) };
    case 'thanks': return { t: L('不客氣！能陪您聊天，我也很開心。', 'You\'re welcome! I enjoy chatting with you too.') };
    case 'bye': return { t: L('好的，您好好休息！想聊天的時候，隨時來找小暖。', 'Okay, have a good rest! Come and chat with me any time.') };
    default: { const f = pick(C_.CHAT_FILLERS); return { t: Math.random() < 0.5 ? f : f + L('對了，', ' By the way, ') + pick(C_.DAILY_QUESTIONS) }; }
  }
}
function contextLine() {
  const d = new Date();
  const lunar = lunarText(d);
  const w = store.get('wx', null);
  const wx = w && Date.now() - w.ts < 6 * 3600e3 ? weatherSentence(w, false) : '';
  const m = mealsOf(dayKey());
  const meals = MEALS.filter(([k]) => m[k]).map(([k]) => `${mealName(k)}${L('：', ': ')}${m[k]}`).join(L('；', '; '));
  if (isEn()) return `[Context] It is now ${spokenTime(d)}, ${fullDate(d)}.${wx ? ' Weather: ' + wx : ''} ${meals ? 'Meals today: ' + meals + '.' : 'No meals recorded today.'}`;
  return `[背景資訊] 現在是${fullDate(d)} ${spokenTime(d)}${lunar ? '（' + lunar + '）' : ''}。${wx ? '天氣：' + wx : ''}${meals ? '今天的飲食紀錄：' + meals + '。' : '今天還沒有飲食紀錄。'}`;
}
function apiHistory() {
  const recent = chatLog.slice(-24).filter((m) => m.t);
  while (recent.length && recent[0].r !== 'u') recent.shift();
  return recent.map((m) => (m.r === 'u'
    ? { role: 'user', content: m.c ? [{ type: 'text', text: m.c }, { type: 'text', text: m.t }] : m.t }
    : { role: 'assistant', content: m.t }));
}
async function sendChat(raw) {
  const text = String(raw || '').trim();
  if (!text) return;
  if (busy) { toast(L('小暖還在想，請稍等一下。', 'Xiao Nuan is still thinking, one moment.')); return; }
  $('#chatInput').value = '';
  autoGrow();
  stopSpeaking();
  const intent = detectIntent(text);
  const meal = maybeLogMeal(text, intent);
  const um = { r: 'u', t: text, c: contextLine(), ts: Date.now() };
  chatLog.push(um);
  saveChat();
  addBubble(um);
  // 緊急狀況和防詐騙提醒：馬上在手機上回答，不等網路
  if (intent === 'emergency' || intent === 'scam' || !S.apiKey || !navigator.onLine) {
    botSay(offlineReply(text, intent, meal));
    return;
  }
  busy = true;
  const holder = addBubble({ r: 'b', t: L('小暖想一想…', 'Xiao Nuan is thinking…') });
  holder.classList.add('thinking');
  const bubble = $('.bubble', holder);
  try {
    const { text: reply, refused } = await aiChat({
      settings: S,
      messages: apiHistory(),
      onText: (t) => { bubble.textContent = t.replace(/[*#`]/g, ''); scrollDown(); },
    });
    holder.remove();
    botSay(refused || !reply ? offlineReply(text, intent, meal) : { t: reply, act: actionsFor(intent) });
  } catch (err) {
    holder.remove();
    toast((await explainError(err, S.lang)).msg, 4500);
    botSay(offlineReply(text, intent, meal));
  } finally {
    busy = false;
  }
}
function autoGrow() {
  const t = $('#chatInput');
  t.style.height = 'auto';
  t.style.height = Math.min(t.scrollHeight, 160) + 'px';
}
$('#composer').onsubmit = (e) => { e.preventDefault(); sendChat($('#chatInput').value); };
$('#chatInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); sendChat(e.target.value); }
});
$('#chatInput').addEventListener('input', autoGrow);
$('#micBtn').onclick = () => listen($('#micBtn'), {
  onText: (t) => { $('#chatInput').value = t; autoGrow(); },
  onDone: (t) => { if (t) sendChat(t); },
});
$('#chips').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.say) sendChat(L(b.dataset.say, b.dataset.sayEn));
  else if (b.dataset.fill) { const i = $('#chatInput'); i.value = L(b.dataset.fill, b.dataset.fillEn); i.focus(); }
};
$('#msgs').onclick = (e) => {
  const b = e.target.closest('.say');
  if (b) speak($('.bubble', b.closest('.msg')).textContent);
};

/* ================= 笑話 ================= */
let curJoke = '';
function showJoke() { curJoke = nextJoke(); $('#jokeText').textContent = curJoke; speak(curJoke); }
enter.joke = showJoke;
$('#jokeNext').onclick = showJoke;
$('#jokeRepeat').onclick = () => speak(curJoke);

/* ================= 故事 ================= */
let curStory = null;
const allStories = () => [
  ...C().STORIES.map((s, i) => ({ ...s, id: S.lang + i })),
  ...store.get('myStories', []).filter((s) => (s.lang || 'zh') === S.lang).map((s) => ({ ...s, mine: true })),
];
enter.story = (arg) => {
  const list = allStories();
  const s = arg && list.find((x) => x.id === arg);
  if (s) { openStory(s); return; }
  $('#storyReader').hidden = true;
  $('#storyListBox').hidden = false;
  $('#storyList').innerHTML = list.map((x) => `<a class="item" href="#/story/${esc(x.id)}"><span class="ic">${x.mine ? '✨' : '📖'}</span><span class="grow">${esc(x.title)}${x.mine ? `<small>${L('小暖編的新故事', 'A new story by Xiao Nuan')}</small>` : ''}</span>›</a>`).join('');
};
const storySpeech = (s) => `${s.title}${L('。', '. ')}${s.text}${L('。想一想：', ' Let\'s think: ')}${s.ask}`;
function openStory(s) {
  curStory = s;
  $('#storyListBox').hidden = true;
  $('#storyReader').hidden = false;
  $('#storyTitle').textContent = s.title;
  $('#storyText').textContent = s.text;
  $('#storyAsk').textContent = L('💭 想一想：', '💭 Let\'s think: ') + s.ask;
  speak(storySpeech(s));
}
$('#storyRepeat').onclick = () => curStory && speak(storySpeech(curStory));
$('#storyTalk').onclick = () => { if (curStory) { pendingBot = curStory.ask; location.hash = '#/chat'; } };
$('#storyNew').onclick = async () => {
  if (!S.apiKey) { toast(L('編新故事要請家人在「設定」裡填好 API 金鑰。', 'New stories need a Claude API key in Settings.'), 4500); return; }
  if (!navigator.onLine) { toast(L('編新故事需要網路。', 'New stories need internet.')); return; }
  const b = $('#storyNew');
  const label = b.textContent;
  b.disabled = true;
  b.textContent = L('✨ 小暖正在編故事，請稍等…', '✨ Xiao Nuan is writing a story…');
  try {
    const s = await aiStory({ settings: S });
    if (!s) throw new Error('empty');
    const item = { ...s, id: 'm' + Date.now(), lang: S.lang };
    store.set('myStories', [...store.get('myStories', []), item].slice(-30));
    location.hash = '#/story/' + item.id;
  } catch (err) {
    toast((await explainError(err, S.lang)).msg, 4500);
  } finally {
    b.disabled = false;
    b.textContent = label;
  }
};

/* ================= 動動腦 ================= */
const Q = { cur: null, phase: 'idle', timer: null, startTimer: null, left: 0, total: 0, lastSay: '' };
const quizScore = () => { const s = store.get('qscore', {}); return s.day === dayKey() ? s.n : 0; };
function renderScore() { const n = quizScore(); $('#qScore').textContent = n; $('#qStars').textContent = '⭐'.repeat(Math.min(n, 10)); }
enter.quiz = () => {
  renderScore();
  $('#qType').value = store.get('qtype', 'mix');
  $('#qStart').hidden = false;
  $('#qBox').hidden = true;
  const sec = Number(S.quizSeconds);
  $('#qRule').textContent = sec
    ? L(`每題 ${sec} 秒。小暖讀完題目，才開始計時。`, `${sec} seconds per question. The timer starts after the question is read.`)
    : L('不限時間，慢慢想。', 'No time limit. Take your time.');
};
$('#qType').onchange = (e) => store.set('qtype', e.target.value);
$('#qGo').onclick = () => { $('#qStart').hidden = true; $('#qBox').hidden = false; nextQuestion(); };
$('#qNext').onclick = nextQuestion;
$('#qRepeat').onclick = () => speak(Q.lastSay);
$('#qReread').onclick = () => {
  if (!Q.cur) return;
  if (Q.phase === 'reading') readThenTime();
  else speak(questionSpeech(Q.cur));
};

function makeMath() {
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const lvl = S.mathLevel;
  const kinds = lvl === 'easy' ? ['add', 'sub', 'money', 'change']
    : lvl === 'hard' ? ['add', 'sub', 'mul', 'money', 'change', 'time', 'two'] : ['add', 'sub', 'mul', 'money', 'change', 'time'];
  const k = pick(kinds);
  let text, say, ans, unit = '';
  if (k === 'add') {
    const max = lvl === 'easy' ? 10 : lvl === 'hard' ? 99 : 50;
    const a = R(2, max), b = R(2, max);
    text = `${a} + ${b} = ?`; say = L(`${a}加${b}等於多少？`, `What is ${a} plus ${b}?`); ans = a + b;
  } else if (k === 'sub') {
    const max = lvl === 'easy' ? 20 : lvl === 'hard' ? 200 : 100;
    const a = R(8, max), b = R(2, a - 3);
    text = `${a} − ${b} = ?`; say = L(`${a}減${b}等於多少？`, `What is ${a} minus ${b}?`); ans = a - b;
  } else if (k === 'mul') {
    const a = R(2, 9), b = R(2, 9);
    text = `${a} × ${b} = ?`; say = L(`${a}乘以${b}等於多少？`, `What is ${a} times ${b}?`); ans = a * b;
  } else if (k === 'money') {
    const f = pick(L(['蘋果', '橘子', '香蕉', '番茄', '白菜'], ['apples', 'oranges', 'bananas', 'tomatoes', 'potatoes']));
    const n = R(2, lvl === 'easy' ? 3 : 6), p = R(2, lvl === 'easy' ? 5 : 9);
    text = L(`買${n}斤${f}，每斤${p}塊錢，一共要多少錢？`, `You buy ${n} pounds of ${f} at ${p} dollars a pound. How much in total?`);
    say = text; ans = n * p; unit = L('塊', ' dollars');
  } else if (k === 'change') {
    const cost = R(2, lvl === 'easy' ? 9 : 45);
    const pay = cost < 10 ? 10 : cost < 20 ? 20 : 50;
    text = L(`買菜花了${cost}塊錢，給了老闆${pay}塊，應該找回多少錢？`, `Groceries cost ${cost} dollars. You pay with ${pay} dollars. How much change do you get?`);
    say = text; ans = pay - cost; unit = L('塊', ' dollars');
  } else if (k === 'time') {
    const h = R(1, 10), d = R(1, 4);
    text = L(`現在是${h}點，再過${d}個小時，是幾點？`, `It is ${h} o'clock now. What time will it be in ${d} hours?`);
    say = text; ans = ((h + d - 1) % 12) + 1; unit = L('點', ' o\'clock');
  } else {
    const a = R(2, 9), b = R(2, 9), c = R(1, 20);
    text = `${a} × ${b} + ${c} = ?`; say = L(`${a}乘以${b}，再加${c}，等於多少？`, `What is ${a} times ${b}, plus ${c}?`); ans = a * b + c;
  }
  const set = new Set([ans]);
  for (const d of shuffle([1, 2, 3, -1, -2, -3, 10, -10, 5, -5])) {
    if (set.size >= 3) break;
    const v = ans + d;
    if (v > 0 && !(k === 'time' && v > 12)) set.add(v);
  }
  return { kind: L('算一算', 'Arithmetic'), text, say, options: shuffle([...set]).map((v) => v + unit), answer: ans + unit };
}
function makePuzzle(kind) {
  const groups = isEn()
    ? { riddle: ['Riddle'], brain: ['Brain teaser'], poem: ['Did you know'] }
    : { riddle: ['猜謎語', '猜字謎'], brain: ['腦筋急轉彎'], poem: ['古詩接龍', '生活常識'] };
  const all = C().PUZZLES;
  const pool = groups[kind] ? all.filter((p) => groups[kind].includes(p.t)) : all;
  const p = pool[bag('pz_' + kind, pool.length)];
  return { kind: p.t, text: p.q, say: p.q, options: shuffle(p.o), answer: p.a, explain: p.x };
}
function makeMemory() {
  const n = S.mathLevel === 'easy' ? 3 : S.mathLevel === 'hard' ? 5 : 4;
  const items = shuffle(C().MEMORY_ITEMS);
  const shown = items.slice(0, n);
  const target = pick(shown);
  const label = (x) => `${x[0]} ${x[1]}`;
  return {
    kind: L('記憶力', 'Memory'), text: L('請記住下面這幾樣東西：', 'Please remember these things:'), mem: shown,
    say: L('請記住這幾樣東西：' + shown.map((x) => x[1]).join('、') + '。記住了，就點下面的按鈕。',
      'Please remember these things: ' + shown.map((x) => x[1]).join(', ') + '. When you have them, tap the button below.'),
    q2: L('剛才出現過的是哪一個？', 'Which one did you just see?'),
    options: shuffle([target, ...items.slice(n, n + 2)]).map(label), answer: label(target),
  };
}
function questionSpeech(q) {
  const o = q.options.map((x) => speechText(x));
  return L(`${q.say} 是${o.slice(0, -1).join('、')}，還是${o[o.length - 1]}？`, `${q.say} Is it ${o.slice(0, -1).join(', ')}, or ${o[o.length - 1]}?`);
}
function nextQuestion() {
  quizStop();
  const type = $('#qType').value;
  let kind = type;
  if (type === 'mix') { const r = Math.random(); kind = r < 0.35 ? 'math' : r < 0.85 ? 'puzzle' : 'memory'; }
  const q = kind === 'math' ? makeMath() : kind === 'memory' ? makeMemory() : makePuzzle(kind);
  Q.cur = q;
  $('#qKind').textContent = q.kind;
  $('#qText').textContent = q.text;
  $('#qResult').hidden = true;
  $('#qNextRow').hidden = true;
  $('#qOpts').innerHTML = '';
  $('#qReread').hidden = false;
  if (q.mem) {
    Q.phase = 'memorize';
    $('#qMem').innerHTML = q.mem.map(([e, n]) => `<div><span>${e}</span>${esc(n)}</div>`).join('');
    $('#qMem').hidden = false;
    $('#qMemReady').hidden = false;
    setTimer('off');
    speak(q.say);
    return;
  }
  $('#qMem').hidden = true;
  $('#qMemReady').hidden = true;
  showOptions(q);
  readThenTime();
}
$('#qMemReady').onclick = () => {
  const q = Q.cur;
  if (!q) return;
  $('#qMem').hidden = true;
  $('#qMemReady').hidden = true;
  $('#qText').textContent = q.q2;
  q.say = q.q2;
  showOptions(q);
  readThenTime();
};
function showOptions(q) {
  $('#qOpts').innerHTML = q.options.map((o, i) => `<button class="opt" type="button" data-i="${i}">${esc(o)}</button>`).join('');
}
$('#qOpts').onclick = (e) => { const b = e.target.closest('.opt'); if (b && !b.disabled) answer(b); };
function readThenTime() {
  const q = Q.cur;
  const sec = Number(S.quizSeconds) || 0;
  Q.phase = 'reading';
  setTimer(sec ? 'wait' : 'off');
  const full = questionSpeech(q);
  let started = false;
  const go = () => {
    if (started || Q.cur !== q || Q.phase !== 'reading') return;
    started = true;
    clearTimeout(Q.startTimer);
    startCountdown(sec);
  };
  clearTimeout(Q.startTimer);
  Q.startTimer = setTimeout(go, Math.min(25000, 1500 + full.length * (isEn() ? 90 : 330)));
  speak(full, go);
}
function startCountdown(sec) {
  Q.phase = 'timing';
  if (!sec) { setTimer('off'); return; }
  Q.left = sec;
  Q.total = sec;
  drawTimer();
  Q.timer = setInterval(() => {
    Q.left -= 1;
    drawTimer();
    if (Q.left <= 0) { clearInterval(Q.timer); Q.timer = null; timeUp(); }
  }, 1000);
}
function setTimer(mode) {
  const t = $('#qTimer');
  t.classList.toggle('off', mode === 'off');
  t.classList.toggle('wait', mode === 'wait');
  t.classList.remove('hurry');
  if (mode === 'wait') { $('#qTimeNum').textContent = L('聽題', 'Listen'); t.style.setProperty('--p', 1); }
}
function drawTimer() {
  const t = $('#qTimer');
  t.classList.remove('wait', 'off');
  $('#qTimeNum').textContent = Math.max(0, Q.left);
  t.style.setProperty('--p', Math.max(0, Q.left) / Q.total);
  t.classList.toggle('hurry', Q.left <= 3);
}
function finishQuestion() {
  Q.phase = 'done';
  clearInterval(Q.timer); Q.timer = null;
  clearTimeout(Q.startTimer);
  setTimer('off');
  $('#qReread').hidden = true;
}
function markOptions(choice) {
  $$('#qOpts .opt').forEach((b) => {
    const o = Q.cur.options[Number(b.dataset.i)];
    b.disabled = true;
    if (o === Q.cur.answer) b.classList.add('right');
    else if (o === choice) b.classList.add('wrong');
  });
}
function showResult(kind, head, body, say, clip) {
  const r = $('#qResult');
  r.className = 'card result ' + kind;
  r.innerHTML = `<div class="head">${esc(head)}</div><div>${esc(body).replace(/\n/g, '<br>')}</div>`;
  r.hidden = false;
  $('#qNextRow').hidden = false;
  Q.lastSay = say;
  const q = Q.cur;
  // 有家人錄的誇獎或打氣，先播錄音，再讀笑話或答案
  if (clip) playClip(clip, () => { if (Q.cur === q && Q.phase === 'done') speak(say); });
  else speak(say);
  setTimeout(() => r.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
}
function answer(btn) {
  const q = Q.cur;
  if (!q || (Q.phase !== 'reading' && Q.phase !== 'timing')) return;
  const choice = q.options[Number(btn.dataset.i)];
  finishQuestion();
  markOptions(choice);
  const ex = q.explain ? q.explain + '\n' : '';
  const sp = L('', ' ');
  if (choice === q.answer) {
    store.set('qscore', { day: dayKey(), n: quizScore() + 1 });
    renderScore();
    celebrate();
    const joke = nextJoke();
    const praise = pick(C().PRAISE);
    const reward = L('獎勵您一個笑話：', 'Here\'s a joke as your prize:');
    const clip = pickClip('praise');
    showResult('good', `🎉 ${praise}`, `${ex}${reward}\n${joke}`, `${clip ? '' : praise + sp}${q.explain ? q.explain + sp : ''}${reward}${sp}${joke}`, clip);
  } else {
    const c = pick(C().COMFORT);
    const right = L('正確答案是：', 'The answer is: ');
    const clip = pickClip('comfort');
    showResult('meh', `💪 ${c}`, `${right}${q.answer}\n${ex}`, `${clip ? '' : c + sp}${right}${speechText(q.answer)}${L('。', '.')}${q.explain ? sp + q.explain : ''}`, clip);
  }
}
function timeUp() {
  const q = Q.cur;
  finishQuestion();
  markOptions(null);
  const t = pick(C().TIMEOUT);
  const right = L('正確答案是：', 'The answer is: ');
  showResult('meh', `⏰ ${t}`, `${right}${q.answer}\n${q.explain || ''}`, `${t}${L('', ' ')}${right}${speechText(q.answer)}${L('。', '.')}`);
}
function quizStop() {
  clearInterval(Q.timer); Q.timer = null;
  clearTimeout(Q.startTimer);
  Q.phase = 'idle';
}
function celebrate() {
  const b = $('#burst');
  b.innerHTML = '';
  const em = ['🎉', '⭐', '👏', '🌟', '🎊', '😄'];
  for (let i = 0; i < 18; i++) {
    const s = document.createElement('i');
    s.textContent = pick(em);
    const ang = Math.random() * Math.PI * 2, dist = 120 + Math.random() * 220;
    s.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
    s.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
    s.style.setProperty('--r', (Math.random() * 360 - 180) + 'deg');
    b.append(s);
  }
  setTimeout(() => (b.innerHTML = ''), 1600);
}

/* ================= 三餐 ================= */
const allMeals = () => store.get('meals', {});
const mealsOf = (day) => allMeals()[day] || {};
function setMeal(day, k, v) {
  const all = allMeals();
  all[day] = { ...(all[day] || {}), [k]: v };
  const keys = Object.keys(all).sort();
  while (keys.length > 60) delete all[keys.shift()];
  store.set('meals', all);
}
enter.meals = renderMeals;
function renderMeals() {
  const today = dayKey();
  const m = mealsOf(today);
  $('#mealsDate').textContent = L('今天是 ', 'Today is ') + dateText();
  $('#mealCards').innerHTML = MEALS.map(([k, , , ic]) => `<div class="card meal"><span class="ic">${ic}</span><div class="grow"><h3>${mealName(k)}</h3><p class="${m[k] ? '' : 'none'}">${m[k] ? esc(m[k]) : L('還沒記喔', 'Not written yet')}</p></div><button class="btn ${m[k] ? '' : 'primary'}" type="button" data-meal="${k}">${m[k] ? L('改一改', 'Change') : L('記一記', 'Write it')}</button></div>`).join('');
  const y = new Date(); y.setDate(y.getDate() - 1);
  const ym = mealsOf(dayKey(y));
  const have = MEALS.filter(([k]) => ym[k]);
  const box = $('#mealRecall');
  if (have.length) {
    const [k] = pick(have);
    const n = mealName(k);
    box.hidden = false;
    box.innerHTML = L(`🧠 <b>考考記性：</b>還記得昨天${n}吃了什麼嗎？先想一想，說出來，再點「看答案」。`, `🧠 <b>Memory check:</b> do you remember what you had for ${n.toLowerCase()} yesterday? Think, say it out loud, then tap "Show answer".`)
      + `<div class="row" style="margin-top:.6rem"><button class="btn" type="button" id="recallShow">${L('👀 看答案', '👀 Show answer')}</button></div><div class="ans" id="recallAns" hidden>${L(`昨天${n}：`, `Yesterday's ${n.toLowerCase()}: `)}${esc(ym[k])}</div>`;
    $('#recallShow').onclick = () => { $('#recallAns').hidden = false; speak(L(`昨天${n}吃的是：${ym[k]}。您記對了嗎？`, `Yesterday's ${n.toLowerCase()} was: ${ym[k]}. Did you remember?`)); };
  } else box.hidden = true;
  const all = allMeals();
  const days = Object.keys(all).filter((d) => d !== today && MEALS.some(([k]) => all[d][k])).sort().reverse().slice(0, 7);
  $('#mealHistory').innerHTML = days.length ? days.map((d) => {
    const [yy, mm, dd] = d.split('-').map(Number);
    return `<div class="card day"><h4>${dateText(new Date(yy, mm - 1, dd))}</h4>${MEALS.filter(([k]) => all[d][k]).map(([k]) => `<p>${mealName(k)}${L('：', ': ')}${esc(all[d][k])}</p>`).join('')}</div>`;
  }).join('') : `<p class="muted">${L('記上幾天以後，這裡會顯示最近吃了什麼。', 'After a few days, your recent meals will show up here.')}</p>`;
}
$('#mealCards').onclick = (e) => {
  const b = e.target.closest('[data-meal]');
  if (!b) return;
  const k = b.dataset.meal;
  const n = mealName(k);
  const q = L(`${n}吃了什麼？`, `What did you have for ${n.toLowerCase()}?`);
  speak(q);
  openSheet(q, mealsOf(dayKey())[k] || '', (v) => {
    const food = v.trim();
    if (!food) return;
    setMeal(dayKey(), k, food);
    renderMeals();
    speak(L('記好了！', 'Saved! ') + pick(C().MEAL_REPLIES));
  });
};

/* 跳出來的輸入框 */
let sheetCb = null;
function openSheet(title, value, cb) {
  $('#sheetTitle').textContent = title;
  $('#sheetInput').value = value;
  $('#sheet').hidden = false;
  sheetCb = cb;
}
function closeSheet() {
  if (rec) stopListening();
  $('#sheet').hidden = true;
  sheetCb = null;
}
$('#sheetSave').onclick = () => { const cb = sheetCb; const v = $('#sheetInput').value; closeSheet(); cb?.(v); };
$('#sheetCancel').onclick = closeSheet;
$('#sheetMic').onclick = () => listen($('#sheetMic'), { onText: (t) => ($('#sheetInput').value = t) });

/* ================= 天氣（Open-Meteo，免費，不需要金鑰） ================= */
const WMO = {
  0: ['☀️', '晴天', 'Sunny'], 1: ['🌤️', '晴時多雲', 'Mostly sunny'], 2: ['⛅', '多雲', 'Partly cloudy'], 3: ['☁️', '陰天', 'Cloudy'],
  45: ['🌫️', '有霧', 'Foggy'], 48: ['🌫️', '有霧', 'Foggy'],
  51: ['🌦️', '毛毛雨', 'Drizzle'], 53: ['🌦️', '毛毛雨', 'Drizzle'], 55: ['🌧️', '毛毛雨', 'Drizzle'], 56: ['🌧️', '凍毛毛雨', 'Freezing drizzle'], 57: ['🌧️', '凍毛毛雨', 'Freezing drizzle'],
  61: ['🌧️', '小雨', 'Light rain'], 63: ['🌧️', '中雨', 'Rain'], 65: ['🌧️', '大雨', 'Heavy rain'], 66: ['🌧️', '凍雨', 'Freezing rain'], 67: ['🌧️', '凍雨', 'Freezing rain'],
  71: ['🌨️', '小雪', 'Light snow'], 73: ['🌨️', '中雪', 'Snow'], 75: ['❄️', '大雪', 'Heavy snow'], 77: ['🌨️', '小雪粒', 'Snow grains'],
  80: ['🌦️', '陣雨', 'Showers'], 81: ['🌧️', '陣雨', 'Showers'], 82: ['⛈️', '大陣雨', 'Heavy showers'], 85: ['🌨️', '陣雪', 'Snow showers'], 86: ['❄️', '大陣雪', 'Heavy snow showers'],
  95: ['⛈️', '雷陣雨', 'Thunderstorm'], 96: ['⛈️', '雷陣雨夾冰雹', 'Thunderstorm with hail'], 99: ['⛈️', '雷陣雨夾冰雹', 'Thunderstorm with hail'],
};
const SNOW = [71, 73, 75, 77, 85, 86];
const RAIN = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99];
const wmo = (c) => WMO[c] || ['🌡️', '天氣', 'Weather'];
const wxDesc = (c) => L(wmo(c)[1], wmo(c)[2]);
const deg = (v, unit) => `${Math.round(v)}°${unit === 'F' ? 'F' : 'C'}`;
const sayDeg = (v, unit) => {
  const n = Math.round(v);
  if (isEn()) return `${n} degrees${unit === 'F' ? ' Fahrenheit' : ''}`;
  return (n < 0 ? '零下' + -n : n) + (unit === 'F' ? '華氏度' : '度');
};
const toC = (v, unit) => (unit === 'F' ? (v - 32) * 5 / 9 : v);
function wxToday(w) {
  const i = w.days.findIndex((d) => d.date === dayKey());
  return i > 0 ? w.days.slice(i) : w.days;
}
function wxTips(w) {
  const t = wxToday(w)[0];
  const max = toC(t.max, w.unit), min = toC(t.min, w.unit);
  const out = [];
  if (min <= 0 || max <= 5) out.push(L('天很冷，出門要穿厚外套，戴好帽子和手套。', 'It\'s very cold. Wear a warm coat, a hat and gloves.'));
  else if (max <= 15) out.push(L('天有點涼，記得加件外套。', 'It\'s a bit chilly. Bring a jacket.'));
  else if (max >= 32) out.push(L('天很熱，多喝水，中午盡量別出門。', 'It\'s very hot. Drink plenty of water and stay in at midday.'));
  else if (max >= 28) out.push(L('天氣熱，注意防曬，多喝水。', 'It\'s hot. Watch the sun and drink water.'));
  if (SNOW.includes(t.code)) out.push(L('下雪路滑，盡量少出門，走路要慢。', 'Snow makes roads slippery. Stay in if you can and walk slowly.'));
  else if ((t.rain ?? 0) >= 50 || RAIN.includes(t.code)) out.push(L('可能會下雨，出門記得帶傘，路滑慢慢走。', 'It may rain. Take an umbrella and walk carefully.'));
  if (!out.length) out.push(L('天氣不錯，適合出門走走。', 'Nice weather for a walk.'));
  return out.join(L('', ' '));
}
function weatherSentence(w, withTip) {
  const t = wxToday(w)[0];
  const here = w.short && w.short !== 'GPS' ? w.short : L('您這裡', 'where you are');
  const rain = t.rain != null && t.rain >= 30 ? L(`，下雨機率百分之${t.rain}`, `, with a ${t.rain} percent chance of rain`) : '';
  const s = L(
    `今天${here}${wxDesc(w.cur.code)}，現在${sayDeg(w.cur.t, w.unit)}，最高${sayDeg(t.max, w.unit)}，最低${sayDeg(t.min, w.unit)}${rain}。`,
    `Today ${here}: ${wxDesc(w.cur.code).toLowerCase()}, ${sayDeg(w.cur.t, w.unit)} now, high ${sayDeg(t.max, w.unit)}, low ${sayDeg(t.min, w.unit)}${rain}. `,
  );
  return s + (withTip ? wxTips(w) : '');
}
// 天氣服務回傳的地名是簡體字，常見地名用字轉成繁體
const S2T = '国國湾灣门門岛島东東广廣长長阳陽龙龍汉漢华華苏蘇尔爾兰蘭亚亞伦倫罗羅马馬乌烏内內达達圣聖萨薩约約纽紐矶磯费費顿頓维維万萬乔喬来來纳納旧舊温溫庆慶滨濱郑鄭济濟厦廈贵貴宁寧鲁魯齐齊园園义義莲蓮韩韓县縣区區镇鎮乡鄉辽遼云雲陕陝肃肅图圖凤鳳迈邁兹茲冈岡宾賓诸諸泽澤卫衛边邊场場桥橋杨楊汤湯沟溝关關观觀宝寶丰豐兴興红紅绿綠黄黃风風';
const S2T_MAP = new Map([...S2T].reduce((a, ch, i, arr) => (i % 2 ? a : [...a, [ch, arr[i + 1]]]), []));
const toTrad = (s) => (isEn() || !s ? s : [...s].map((ch) => S2T_MAP.get(ch) || ch).join(''));
async function geocodeCity(city) {
  const tries = [city];
  if (/[㐀-鿿]/.test(city)) {
    const t = city.replace(/臺/g, '台');
    tries.push(t, t + '市');
  }
  let g = null;
  for (const name of [...new Set(tries)]) {
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=${isEn() ? 'en' : 'zh'}&format=json`);
    if (!r.ok) throw new Error('geo');
    g = (await r.json()).results?.[0];
    if (g) break;
  }
  if (!g) throw new Error('nocity');
  const clean = (s) => toTrad(String(s || '').split(' or ')[0]);
  S.lat = g.latitude; S.lon = g.longitude;
  S.placeShort = clean(g.name);
  const extra = [g.admin1 !== g.name ? clean(g.admin1) : '', clean(g.country)].filter(Boolean).join(L('，', ', '));
  S.place = S.placeShort + (extra ? L(`（${extra}）`, ` (${extra})`) : '');
  saveSettings();
  return g;
}
function gpsLocate() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) { rej(new Error('nogps')); return; }
    navigator.geolocation.getCurrentPosition((p) => {
      S.lat = +p.coords.latitude.toFixed(3); S.lon = +p.coords.longitude.toFixed(3);
      S.place = 'GPS'; S.placeShort = 'GPS';
      saveSettings();
      res();
    }, rej, { timeout: 15000, maximumAge: 3600e3 });
  });
}
async function fetchWeather() {
  if (S.lat == null || S.lon == null) {
    if (S.city) await geocodeCity(S.city); else await gpsLocate();
  }
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${S.lat}&longitude=${S.lon}`
    + '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code'
    + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=4'
    + (S.tempUnit === 'F' ? '&temperature_unit=fahrenheit' : '');
  const r = await fetch(u);
  if (!r.ok) throw new Error('wx');
  const d = await r.json();
  const w = {
    ts: Date.now(), place: S.place, short: S.placeShort, unit: S.tempUnit,
    cur: { t: d.current.temperature_2m, feel: d.current.apparent_temperature, code: d.current.weather_code, hum: d.current.relative_humidity_2m },
    days: d.daily.time.map((t, i) => ({ date: t, code: d.daily.weather_code[i], max: d.daily.temperature_2m_max[i], min: d.daily.temperature_2m_min[i], rain: d.daily.precipitation_probability_max?.[i] ?? null })),
  };
  store.set('wx', w);
  return w;
}
const placeLabel = (p) => (p === 'GPS' ? L('您這裡（手機定位）', 'Your location (GPS)') : p || '');
function renderWeather(w) {
  const names = L(['今天', '明天', '後天'], ['Today', 'Tomorrow', 'Next day']);
  $('#wxBox').innerHTML = `<div class="place">📍 ${esc(placeLabel(w.place))}</div><div class="now-ic">${wmo(w.cur.code)[0]}</div><div class="now-d">${wxDesc(w.cur.code)}</div><div class="now-t">${deg(w.cur.t, w.unit)}</div><div class="muted">${L('體感', 'Feels like')} ${deg(w.cur.feel, w.unit)} · ${L('濕度', 'Humidity')} ${Math.round(w.cur.hum)}%</div>`
    + `<div class="days">${wxToday(w).slice(0, 3).map((d, i) => `<div><b>${names[i]}</b><span>${wmo(d.code)[0]}</span>${wxDesc(d.code)}<br>${Math.round(d.max)}° / ${Math.round(d.min)}°${d.rain != null ? `<br>💧${d.rain}%` : ''}</div>`).join('')}</div>`
    + `<div class="tip">💡 ${esc(wxTips(w))}</div>`;
  const t = new Date(w.ts);
  $('#wxNote').textContent = L('更新於 ', 'Updated ') + `${dateText(t)} ${timeText(t)}` + (navigator.onLine ? '' : L('（現在沒有網路）', ' (offline now)'));
}
async function refreshWeather({ say = true } = {}) {
  if (!navigator.onLine) {
    if (!store.get('wx', null)) $('#wxBox').innerHTML = `<p class="big-text">${L('現在沒有網路，暫時查不到天氣。', 'No internet right now, so the weather can\'t be checked.')}</p>`;
    else $('#wxNote').textContent = L('現在沒有網路，顯示的是之前查到的天氣。', 'Offline: showing the weather from earlier.');
    return;
  }
  $('#wxNote').textContent = L('正在查天氣…', 'Checking the weather…');
  try {
    const w = await fetchWeather();
    if (current !== 'weather') return;
    renderWeather(w);
    if (say) speak(weatherSentence(w, true));
  } catch (e) {
    if (current !== 'weather') return;
    const why = e?.message === 'nocity' ? L('找不到設定裡的城市，請家人換個寫法（比如英文名）。', 'The city in Settings wasn\'t found. Try another spelling.')
      : e?.code === 1 || e?.message === 'nogps' ? L('不知道您在哪裡。請家人在「設定」裡填一下所在城市。', 'Location unknown. Please enter a city in Settings.')
        : L('暫時查不到天氣，請稍後再試。', 'Couldn\'t get the weather. Please try again later.');
    $('#wxNote').textContent = why;
    if (!store.get('wx', null)) $('#wxBox').innerHTML = `<p class="big-text">${esc(why)}</p><a class="btn wide" href="#/settings">${L('⚙️ 去設定', '⚙️ Settings')}</a>`;
  }
}
enter.weather = () => {
  const w = store.get('wx', null);
  if (w) renderWeather(w); else $('#wxBox').innerHTML = `<p class="big-text">${L('正在查天氣…', 'Checking the weather…')}</p>`;
  if (!w || Date.now() - w.ts > 30 * 60e3) refreshWeather({ say: true });
  else speak(weatherSentence(w, true));
};
$('#wxSpeak').onclick = () => { const w = store.get('wx', null); if (w) speak(weatherSentence(w, true)); };
$('#wxRefresh').onclick = () => refreshWeather({ say: true });

/* ================= 新聞（要網路和 API 金鑰） ================= */
enter.news = renderNews;
const NUM = ['一', '二', '三', '四', '五', '六'];
function renderNews() {
  const n = store.get('news', null);
  if (n?.items?.length && n.lang === S.lang) {
    $('#newsList').innerHTML = n.items.map((it, i) => `<div class="card news"><h3>${esc(it.title)}</h3><p>${esc(it.text)}</p><button class="say" type="button" data-i="${i}">${L('🔊 讀這則', '🔊 Read this one')}</button></div>`).join('');
    $('#newsNote').textContent = L(`這是 ${n.date} 的新聞`, `News from ${n.date}`) + (n.day === dayKey() ? L('。', '.') : L('（不是今天的）。', ' (not today\'s).'));
    $('#newsSpeak').hidden = false;
  } else {
    $('#newsList').innerHTML = '';
    $('#newsNote').textContent = S.apiKey ? L('點下面的按鈕，小暖去網路上找今天的新聞。', 'Tap the button below and Xiao Nuan will find today\'s news.') : L('聽新聞需要網路，還要請家人在「設定」裡填好 API 金鑰。', 'News needs internet and a Claude API key in Settings.');
    $('#newsSpeak').hidden = true;
  }
}
function speakAllNews() {
  const n = store.get('news', null);
  if (!n?.items?.length) return;
  speak(L(`${n.date}的新聞。`, `The news for ${n.date}. `) + n.items.map((it, i) => L(`第${NUM[i]}則，${it.title}。${it.text}`, `Number ${i + 1}: ${it.title}. ${it.text} `)).join(''));
}
$('#newsSpeak').onclick = speakAllNews;
$('#newsList').onclick = (e) => {
  const b = e.target.closest('.say');
  if (!b) return;
  const it = store.get('news', null)?.items?.[Number(b.dataset.i)];
  if (it) speak(`${it.title}${L('。', '. ')}${it.text}`);
};
$('#newsGet').onclick = async () => {
  if (!S.apiKey) { toast(L('請家人先在「設定」裡填好 API 金鑰。', 'Please add a Claude API key in Settings first.'), 4500); return; }
  if (!navigator.onLine) { toast(L('現在沒有網路。', 'No internet right now.')); return; }
  const b = $('#newsGet');
  const label = b.textContent;
  b.disabled = true;
  b.textContent = L('🔎 小暖正在找新聞，要等一下…', '🔎 Finding the news, this takes a moment…');
  try {
    const items = await aiNews({ settings: S, dateText: fullDate() });
    if (!items.length) throw new Error('empty');
    store.set('news', { ts: Date.now(), day: dayKey(), date: dateText(), lang: S.lang, items });
    if (current === 'news') { renderNews(); speakAllNews(); }
  } catch (err) {
    toast((await explainError(err, S.lang)).msg, 4500);
  } finally {
    b.disabled = false;
    b.textContent = label;
  }
};

/* ================= 音樂 ================= */
// 手機裡的資料庫：tracks 放音樂，clips 放家人的錄音
let dbPromise = null;
function idb() {
  if (!dbPromise) {
    dbPromise = new Promise((res, rej) => {
      const r = indexedDB.open('xiaonuan', 2);
      r.onupgradeneeded = () => {
        const db = r.result;
        for (const name of ['tracks', 'clips']) if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: 'id' });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => { dbPromise = null; rej(r.error); };
    });
  }
  return dbPromise;
}
async function dbAll(name) {
  const db = await idb();
  return new Promise((res, rej) => {
    const q = db.transaction(name).objectStore(name).getAll();
    q.onsuccess = () => res(q.result.sort((a, b) => a.added - b.added));
    q.onerror = () => rej(q.error);
  });
}
async function dbWrite(name, fn) {
  const db = await idb();
  return new Promise((res, rej) => {
    const tx = db.transaction(name, 'readwrite');
    fn(tx.objectStore(name));
    tx.oncomplete = res;
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error);
  });
}
const tracksAll = () => dbAll('tracks');
const trackWrite = (fn) => dbWrite('tracks', fn);
const TUNES = [
  { zh: '小星星', en: 'Twinkle, Twinkle, Little Star', note: ['法國民謠', 'French folk tune'], bpm: 100, notes: 'C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2 G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2 C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2' },
  { zh: '兩隻老虎', en: 'Frère Jacques', note: ['兒歌', 'Children\'s song'], bpm: 120, notes: 'C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4:2 E4 F4 G4:2 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 C4 G3 C4:2 C4 G3 C4:2' },
  { zh: '歡樂頌', en: 'Ode to Joy', note: ['貝多芬', 'Beethoven'], bpm: 110, notes: 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:0.5 D4:2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:0.5 C4:2' },
];
const tuneName = (t) => L(t.zh, t.en);
const M = { list: [], idx: -1, url: null, tune: null };
let actx = null, tuneGain = null, tuneTimer = null;
enter.music = async () => { await renderTracks(); renderTunes(); updateNow(); };
async function renderTracks() {
  try { M.list = await tracksAll(); } catch { M.list = []; }
  $('#trackList').innerHTML = M.list.length
    ? M.list.map((t, i) => `<div class="item ${i === M.idx ? 'playing' : ''}" data-i="${i}"><span class="ic">🎵</span><span class="grow">${esc(t.name)}</span><button class="del" type="button" data-del="${esc(t.id)}" aria-label="${L('刪除', 'Delete')}">🗑️</button></div>`).join('')
    : `<p class="muted">${L('還沒有加歌。點下面的按鈕，從手機裡選幾首喜歡的歌吧。', 'No songs yet. Tap the button below to pick some from this phone.')}</p>`;
}
function renderTunes() {
  $('#tuneList').innerHTML = TUNES.map((t, i) => `<button class="item ${M.tune === t ? 'playing' : ''}" type="button" data-t="${i}"><span class="ic">🎼</span><span class="grow">${esc(tuneName(t))}<small>${esc(L(...t.note))}</small></span>${M.tune === t ? '⏹' : '▶'}</button>`).join('');
}
function updateNow() {
  const p = $('#player');
  const playing = !!M.tune || (M.idx >= 0 && !p.paused);
  $('#mPlay').textContent = playing ? '⏸' : '▶';
  $('#nowPlaying').textContent = M.tune ? L('🎶 正在播放：', '🎶 Playing: ') + tuneName(M.tune)
    : M.idx >= 0 && M.list[M.idx] ? (p.paused ? L('⏸ 暫停了：', '⏸ Paused: ') : L('🎶 正在播放：', '🎶 Playing: ')) + M.list[M.idx].name
      : L('還沒有播放', 'Nothing playing');
}
function playTrack(i) {
  stopTune();
  stopSpeaking();
  const t = M.list[i];
  if (!t) return;
  M.idx = i;
  if (M.url) URL.revokeObjectURL(M.url);
  M.url = URL.createObjectURL(new Blob([t.buf], { type: t.type || 'audio/mpeg' }));
  const p = $('#player');
  p.src = M.url;
  p.play().catch(() => toast(L('這首歌放不了，可能格式不支援。', 'This song can\'t be played. The format may not be supported.')));
  $$('#trackList .item').forEach((el) => el.classList.toggle('playing', Number(el.dataset.i) === i));
  updateNow();
}
function noteFreq(n) {
  const m = /^([A-G])(#?)(\d)$/.exec(n);
  const semi = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0);
  return 440 * Math.pow(2, (12 * (Number(m[3]) + 1) + semi - 69) / 12);
}
function playTune(i) {
  stopTune();
  $('#player').pause();
  stopSpeaking();
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { toast(L('這支手機不能播放內建小曲。', 'This phone can\'t play the built-in tunes.')); return; }
  actx = actx || new AC();
  actx.resume?.();
  const tune = TUNES[i];
  tuneGain = actx.createGain();
  tuneGain.gain.value = 0.22;
  tuneGain.connect(actx.destination);
  const beat = 60 / tune.bpm;
  let t = actx.currentTime + 0.1;
  for (const tok of tune.notes.split(/\s+/)) {
    const [n, len = '1'] = tok.split(':');
    const dur = beat * Number(len);
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = 'triangle';
    o.frequency.value = noteFreq(n) * 2; // 高八度，手機喇叭聽得更清楚
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + 0.02);
    g.gain.setValueAtTime(1, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0, t + dur * 0.95);
    o.connect(g); g.connect(tuneGain);
    o.start(t); o.stop(t + dur);
    t += dur;
  }
  M.tune = tune;
  updateNow(); renderTunes();
  tuneTimer = setTimeout(() => { M.tune = null; tuneGain = null; updateNow(); renderTunes(); }, (t - actx.currentTime) * 1000 + 300);
}
function stopTune() {
  clearTimeout(tuneTimer);
  if (tuneGain) { try { tuneGain.disconnect(); } catch { /* 忽略 */ } tuneGain = null; }
  if (M.tune) { M.tune = null; updateNow(); renderTunes(); }
}
$('#tuneList').onclick = (e) => {
  const b = e.target.closest('[data-t]');
  if (!b) return;
  const t = TUNES[Number(b.dataset.t)];
  if (M.tune === t) stopTune(); else playTune(Number(b.dataset.t));
};
$('#trackList').onclick = async (e) => {
  const del = e.target.closest('[data-del]');
  if (del) {
    const t = M.list.find((x) => x.id === del.dataset.del);
    if (t && confirm(L(`要刪掉「${t.name}」嗎？`, `Delete "${t.name}"?`))) {
      if (M.list[M.idx]?.id === t.id) { $('#player').pause(); M.idx = -1; }
      await trackWrite((s) => s.delete(t.id));
      await renderTracks();
      updateNow();
    }
    return;
  }
  const it = e.target.closest('[data-i]');
  if (it) playTrack(Number(it.dataset.i));
};
$('#mAdd').onchange = async (e) => {
  const files = [...e.target.files];
  let n = 0;
  for (const f of files) {
    try {
      const buf = await f.arrayBuffer();
      await trackWrite((s) => s.put({ id: 't' + Date.now() + Math.random().toString(36).slice(2, 7), name: f.name.replace(/\.[^.]+$/, ''), type: f.type, buf, added: Date.now() }));
      n++;
    } catch { toast(L('有一首歌存不進去，可能是手機空間不夠。', 'A song couldn\'t be saved. The phone may be out of space.'), 4000); }
  }
  e.target.value = '';
  if (n) toast(L(`加好了 ${n} 首歌 🎵`, `Added ${n} song${n > 1 ? 's' : ''} 🎵`));
  navigator.storage?.persist?.();
  await renderTracks();
};
$('#mPlay').onclick = () => {
  if (M.tune) { stopTune(); return; }
  const p = $('#player');
  if (M.idx < 0) { if (M.list.length) playTrack(0); else toast(L('先加幾首歌，或者聽聽下面的內建小曲。', 'Add some songs first, or try a built-in tune below.')); return; }
  if (p.paused) p.play(); else p.pause();
};
$('#mNext').onclick = () => { if (M.list.length) playTrack((M.idx + 1) % M.list.length); };
$('#mPrev').onclick = () => { if (M.list.length) playTrack((M.idx - 1 + M.list.length) % M.list.length); };
$('#player').addEventListener('play', updateNow);
$('#player').addEventListener('pause', updateNow);
$('#player').addEventListener('ended', () => { if (M.list.length) playTrack((M.idx + 1) % M.list.length); });

/* ================= 設定 ================= */
const FIELDS = ['lang', 'callName', 'fontSize', 'rate', 'voiceZh', 'autoSpeak', 'city', 'tempUnit', 'quizSeconds', 'mathLevel', 'familyName', 'familyPhone', 'emergency', 'address', 'apiKey', 'model', 'newsPref'];
const applyLook = () => { document.documentElement.dataset.size = S.fontSize; };
enter.settings = () => {
  const f = $('#setForm');
  for (const k of FIELDS) {
    const el = f.elements[k];
    if (!el) continue;
    if (el.type === 'checkbox') el.checked = !!S[k]; else el.value = S[k] ?? '';
  }
  $('#placeNote').textContent = S.place ? L('天氣位置：', 'Weather location: ') + placeLabel(S.place) : '';
};
$('#setForm').onsubmit = async (e) => {
  e.preventDefault();
  const f = e.target;
  const old = { city: S.city, unit: S.tempUnit, lang: S.lang };
  for (const k of FIELDS) {
    const el = f.elements[k];
    if (!el) continue;
    S[k] = el.type === 'checkbox' ? el.checked : el.value.trim();
  }
  applyLook();
  let msg = L('設定儲存好了 ✅', 'Settings saved ✅');
  if (S.city !== old.city) {
    S.lat = S.lon = null; S.place = ''; S.placeShort = '';
    store.set('wx', null);
    if (S.city && navigator.onLine) {
      try { await geocodeCity(S.city); msg = L('找到了：', 'Found: ') + S.place; } catch { msg = L('找不到這個城市，換個寫法試試（比如英文名）。', 'City not found. Try another spelling.'); }
    }
  }
  if (S.tempUnit !== old.unit) store.set('wx', null);
  saveSettings();
  if (S.lang !== old.lang) { applyLang(); route(); }
  $('#placeNote').textContent = S.place ? L('天氣位置：', 'Weather location: ') + placeLabel(S.place) : '';
  toast(msg, 3500);
};
$('#useGps').onclick = async () => {
  try {
    S.lat = S.lon = null;
    await gpsLocate();
    S.city = '';
    $('#setForm').elements.city.value = '';
    store.set('wx', null);
    saveSettings();
    $('#placeNote').textContent = L('天氣位置：', 'Weather location: ') + placeLabel(S.place);
    toast(L('定位好了 ✅', 'Location set ✅'));
  } catch { toast(L('定位沒有成功，可以直接填城市名稱。', 'Couldn\'t get the location. Please type a city instead.'), 4500); }
};
$('#testVoice').onclick = () => {
  const f = $('#setForm');
  S.voiceZh = f.elements.voiceZh.value;
  S.rate = f.elements.rate.value;
  const name = f.elements.callName.value.trim();
  speak(L(`${name ? name + '，' : ''}您好！我是小暖，以後我陪您聊天、講笑話。`, `${name ? name + ', ' : ''}hello! I'm Xiao Nuan. I'll keep you company, chat and tell jokes.`));
};
$('#clearChat').onclick = () => {
  if (confirm(L('要清除和小暖的聊天紀錄嗎？', 'Clear the chat history with Xiao Nuan?'))) { chatLog = []; saveChat(); toast(L('聊天紀錄清除了', 'Chat history cleared')); }
};

/* ================= 提醒（吃藥、熱敷眼睛、散步…） ================= */
const PRESETS = [
  ['💊', '吃藥', 'Take medicine', '08:00'], ['👁️', '熱敷眼睛', 'Warm compress on the eyes', '10:00'],
  ['🚶', '出去散步', 'Go for a walk', '16:00'], ['💧', '喝杯水', 'Drink a glass of water', '15:00'],
  ['🩺', '量血壓', 'Check blood pressure', '07:30'], ['🤸', '做伸展操', 'Do some stretches', '11:00'],
  ['📞', '打電話給家人', 'Call the family', '19:00'], ['⏰', '', '', '09:00'],
];
const getRems = () => store.get('reminders', []);
const saveRems = (list) => store.set('reminders', list);
const remLog = () => { const l = store.get('remlog', {}); return l.day === dayKey() ? l : { day: dayKey(), s: {} }; };
function setRemState(id, st) { const l = remLog(); l.s[id] = st; store.set('remlog', l); }
const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const atTime = (t) => { const [h, m] = t.split(':').map(Number); return new Date(2000, 0, 1, h, m); };
const timeLabel = (t) => (isEn() ? atTime(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : t);
const sortRems = (list) => list.slice().sort((a, b) => toMin(a.time) - toMin(b.time));
function remStatus(r) {
  if (r.from && r.from > dayKey()) return 'tomorrow';
  const st = remLog().s[r.id] || '';
  if (st === 'done' || st === 'skip') return st;
  if (nowMin() < toMin(r.time)) return 'later';
  if (st.startsWith('snooze:') && Date.now() < Number(st.slice(7))) return 'snoozed';
  return nowMin() - toMin(r.time) <= 180 ? 'due' : 'missed';
}
const statusText = (s) => ({
  done: L('✅ 做好了', '✅ Done'), skip: L('今天不用', 'Skipped today'), later: L('還沒到', 'Later'), tomorrow: L('明天開始', 'Starts tomorrow'),
  snoozed: L('⏳ 等一下', '⏳ Snoozed'), due: L('⏰ 該做了', '⏰ Now'), missed: L('❔ 沒做到', '❔ Missed'),
}[s]);
function drawHomeRem() {
  const el = $('#homeRem');
  const list = sortRems(getRems());
  el.hidden = !list.length;
  el.innerHTML = list.length ? `<div class="head">${L('⏰ 今天的提醒', '⏰ Today\'s reminders')}</div>`
    + list.slice(0, 6).map((r) => `<div class="r"><span>${r.icon} ${esc(timeLabel(r.time))} ${esc(r.label)}</span><span>${statusText(remStatus(r))}</span></div>`).join('') : '';
}
enter.remind = renderRemind;
function renderRemind() {
  $('#remDate').textContent = L('今天是 ', 'Today is ') + dateText();
  const list = sortRems(getRems());
  $('#remList').innerHTML = list.length ? list.map((r) => {
    const s = remStatus(r);
    const cls = s === 'done' ? 'done' : s === 'due' || s === 'missed' ? 'due' : '';
    const doneBtn = s === 'due' || s === 'missed' || s === 'snoozed' ? `<button class="btn primary" type="button" data-done="${esc(r.id)}">${L('做好了', 'Done')}</button>` : '';
    return `<div class="card rem-item"><span class="ic">${r.icon}</span><div class="grow"><h3>${esc(timeLabel(r.time))}　${esc(r.label)}</h3>${r.note ? `<p>${esc(r.note)}</p>` : ''}<span class="st ${cls}">${statusText(s)}</span></div>${doneBtn}<button class="edit" type="button" data-edit="${esc(r.id)}" aria-label="${L('修改', 'Edit')}">✏️</button></div>`;
  }).join('') : `<p class="muted">${L('還沒有提醒。從下面選一個加進來吧。', 'No reminders yet. Pick one below to add it.')}</p>`;
  $('#remPresets').innerHTML = PRESETS.map((p, i) => `<button type="button" data-preset="${i}">${p[0]} ${esc(p[1] ? L(p[1], p[2]) : L('其他', 'Other'))}</button>`).join('');
}
$('#remList').onclick = (e) => {
  const d = e.target.closest('[data-done]');
  if (d) { setRemState(d.dataset.done, 'done'); renderRemind(); speak(pick(L(['做得好！', '太棒了，記得真清楚！'], ['Well done!', 'Great job!']))); return; }
  const ed = e.target.closest('[data-edit]');
  if (ed) openRemEdit(getRems().find((r) => r.id === ed.dataset.edit));
};
$('#remPresets').onclick = (e) => {
  const b = e.target.closest('[data-preset]');
  if (!b) return;
  const p = PRESETS[Number(b.dataset.preset)];
  openRemEdit({ id: '', icon: p[0], label: p[1] ? L(p[1], p[2]) : '', time: p[3], note: '' });
};
let remEditing = null;
function openRemEdit(r) {
  if (!r) return;
  remEditing = r;
  $('#remEditTitle').textContent = `${r.icon} ` + (r.id ? L('修改提醒', 'Edit reminder') : L('新的提醒', 'New reminder'));
  $('#remTime').value = r.time;
  $('#remLabel').value = r.label;
  $('#remNote').value = r.note || '';
  $('#remDelete').hidden = !r.id;
  $('#remEdit').hidden = false;
}
const closeRemEdit = () => { $('#remEdit').hidden = true; remEditing = null; };
$('#remCancel').onclick = closeRemEdit;
$('#remSave').onclick = () => {
  const r = remEditing;
  if (!r) return;
  const label = $('#remLabel').value.trim();
  const time = $('#remTime').value;
  if (!label || !/^\d\d:\d\d$/.test(time)) { toast(L('請填好時間和要做什麼。', 'Please fill in the time and what to do.')); return; }
  const item = { ...r, id: r.id || 'r' + Date.now(), label, time, note: $('#remNote').value.trim() };
  // 新加的提醒如果今天的時間已經過了，就從明天開始，不要馬上跳出來
  if (!r.id && toMin(time) <= nowMin()) { const t = new Date(); t.setDate(t.getDate() + 1); item.from = dayKey(t); }
  saveRems([...getRems().filter((x) => x.id !== item.id), item]);
  closeRemEdit();
  renderRemind();
  toast(L('提醒設定好了 ✅', 'Reminder saved ✅'));
};
$('#remDelete').onclick = () => {
  const r = remEditing;
  if (!r?.id || !confirm(L(`要刪除「${r.label}」這個提醒嗎？`, `Delete the reminder "${r.label}"?`))) return;
  saveRems(getRems().filter((x) => x.id !== r.id));
  closeRemEdit();
  renderRemind();
};
// 匯出成手機行事曆檔案（.ics）：每天重複，到時間手機會響
$('#remIcs').onclick = (e) => {
  e.preventDefault();
  const list = getRems();
  if (!list.length) { toast(L('先加幾個提醒。', 'Add some reminders first.')); return; }
  const d = new Date();
  const ymd = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const stamp = d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const ics = (s) => String(s).replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Xiaonuan//Reminders//ZH', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const r of list) {
    const [h, m] = r.time.split(':');
    lines.push('BEGIN:VEVENT', `UID:${r.id}@xiaonuan`, `DTSTAMP:${stamp}`, `DTSTART:${ymd}T${h}${m}00`, 'DURATION:PT15M', 'RRULE:FREQ=DAILY', `SUMMARY:${ics(r.icon + ' ' + r.label)}`);
    if (r.note) lines.push(`DESCRIPTION:${ics(r.note)}`);
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${ics(r.label)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'xiaonuan-reminders.ics';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  toast(L('打開下載的檔案，選「加入行事曆」。', 'Open the downloaded file and choose "Add to Calendar".'), 6000);
};
// 到時間跳出來提醒（App 開著的時候）
let remShowing = null, remSpeakTimer = null;
function chime() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    actx = actx || new AC();
    actx.resume?.();
    const t0 = actx.currentTime;
    [880, 660, 880].forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      const t = t0 + i * 0.35;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.32);
    });
  } catch { /* 忽略 */ }
}
const remSay = (r) => L(`${hi()}${spokenTime(atTime(r.time))}了，該${r.label}了。${r.note || ''}`, `${hi()}it's ${timeLabel(r.time)}. Reminder: ${r.label}. ${r.note || ''}`);
function showRemPop(r) {
  remShowing = r;
  $('#remPopIc').textContent = r.icon;
  $('#remPopTitle').textContent = `${timeLabel(r.time)}　${r.label}`;
  $('#remPopNote').textContent = r.note || L('做好了就點下面的按鈕。', 'Tap the button below when it\'s done.');
  $('#remPop').hidden = false;
  chime();
  let count = 0;
  const clip = pickClip('remind', r.id); // 家人錄的提醒（例如客家話「阿婆，食藥囉」）優先
  const sayIt = () => {
    if (remShowing !== r) return;
    count++;
    sayOrPlay(remSay(r), clip);
    if (count < 3) remSpeakTimer = setTimeout(sayIt, 120000); // 沒回應就每兩分鐘再說一次，最多三次
  };
  remSpeakTimer = setTimeout(sayIt, 1000);
}
$('#remReplay').onclick = () => { if (remShowing) sayOrPlay(remSay(remShowing), pickClip('remind', remShowing.id)); };
function closeRemPop(state) {
  const r = remShowing;
  if (!r) return;
  clearTimeout(remSpeakTimer);
  remShowing = null;
  $('#remPop').hidden = true;
  setRemState(r.id, state);
  stopSpeaking();
  if (current === 'remind') renderRemind();
  if (current === 'home') drawHomeRem();
}
$('#remDone').onclick = () => { closeRemPop('done'); speak(L('做得好！', 'Well done!')); };
$('#remSnooze').onclick = () => { closeRemPop('snooze:' + (Date.now() + 10 * 60e3)); toast(L('好的，10 分鐘後再提醒您。', 'Okay, I\'ll remind you again in 10 minutes.')); };
$('#remSkip').onclick = () => closeRemPop('skip');
function checkReminders() {
  if (current === 'home') drawHomeRem();
  if (remShowing || document.hidden) return;
  const due = sortRems(getRems()).find((r) => remStatus(r) === 'due');
  if (due) showRemPop(due);
}
setInterval(checkReminders, 20000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (current === 'home') updateClock();
  checkReminders();
});

/* ================= 家人的聲音（錄音，可以用客家話、台語等方言） ================= */
const CLIP_USES = [
  ['message', '💌', '想聽就聽的留言', 'A message to play any time'],
  ['greeting', '🌅', '每天的問候（首頁）', 'Daily greeting (home screen)'],
  ['remind', '⏰', '提醒的時候播', 'Play with a reminder'],
  ['praise', '🎉', '答對的時候播', 'Play after a correct answer'],
  ['comfort', '💪', '答錯的時候打氣', 'Play after a wrong answer'],
];
const useInfo = (u) => CLIP_USES.find((x) => x[0] === u) || CLIP_USES[0];
let CLIPS = [];
async function loadClips() { try { CLIPS = await dbAll('clips'); } catch { CLIPS = []; } }
function pickClip(use, reminderId) {
  let pool = CLIPS.filter((c) => c.use === use);
  if (use === 'remind') {
    const own = pool.filter((c) => c.reminderId && c.reminderId === reminderId);
    pool = own.length ? own : pool.filter((c) => !c.reminderId);
  }
  return pool.length ? pick(pool) : null;
}
// 播一段錄音；播完（或播不了）時呼叫 onend。回傳 Promise<是否播成功>
function playClip(c, onend) {
  stopSpeaking();
  $('#player').pause();
  stopTune();
  if (clipUrl) URL.revokeObjectURL(clipUrl);
  clipUrl = URL.createObjectURL(c.blob || new Blob([c.buf], { type: c.type || 'audio/mp4' }));
  clipPlayer.src = clipUrl;
  document.body.classList.add('speaking');
  let ended = false;
  const end = () => { if (ended) return; ended = true; document.body.classList.remove('speaking'); onend?.(); };
  clipPlayer.onended = end;
  return clipPlayer.play().then(() => true).catch(() => { end(); return false; });
}
// 有家人的錄音就播錄音，沒有（或播不了）就用朗讀
function sayOrPlay(text, clip) {
  if (!clip) { speak(text); return; }
  playClip(clip).then((ok) => { if (!ok) speak(text); });
}
function drawHomeVoice() {
  const el = $('#homeVoice');
  const has = CLIPS.some((x) => x.use === 'greeting' || x.use === 'message');
  el.hidden = !has;
  if (!has) return;
  const heard = store.get('voiceHeard', '') === dayKey();
  el.innerHTML = `<span class="ic">💌</span><span class="grow">${heard ? L('再聽一次家人的話', 'Hear your family again') : L('家人錄了話給您，點一下聽', 'Your family left you a message. Tap to listen')}</span><span class="play">▶</span>`;
}
$('#homeVoice').onclick = () => {
  const g = CLIPS.filter((x) => x.use === 'greeting');
  const c = g.length ? pick(g) : CLIPS.filter((x) => x.use === 'message').sort((a, b) => b.added - a.added)[0];
  if (!c) return;
  store.set('voiceHeard', dayKey());
  drawHomeVoice();
  playClip(c);
};
enter.voices = renderVoices;
function renderVoices() {
  const msgs = CLIPS.filter((c) => c.use === 'message' || c.use === 'greeting').sort((a, b) => b.added - a.added);
  $('#voiceMsgs').innerHTML = msgs.length
    ? msgs.map((c) => `<button class="item" type="button" data-play="${esc(c.id)}"><span class="ic">${useInfo(c.use)[1]}</span><span class="grow">${esc(c.name)}<small>${esc(dateText(new Date(c.added)))}</small></span>▶</button>`).join('')
    : `<p class="muted">${L('還沒有家人的錄音。請家人點下面的「錄一段新的」，用客家話、台語或任何方言錄幾句話。', 'No family recordings yet. Ask family to tap "Record a new one" below and record a few words in Hakka, Taiwanese or any dialect.')}</p>`;
  const keepUse = $('#clipUse').value || 'message';
  const keepRem = $('#clipRem').value || '';
  $('#clipUse').innerHTML = CLIP_USES.map(([v, ic, zh, en]) => `<option value="${v}">${ic} ${esc(L(zh, en))}</option>`).join('');
  $('#clipUse').value = keepUse;
  $('#clipRem').innerHTML = `<option value="">${L('每一個提醒都可以用', 'Any reminder')}</option>` + sortRems(getRems()).map((r) => `<option value="${esc(r.id)}">${r.icon} ${esc(timeLabel(r.time))} ${esc(r.label)}</option>`).join('');
  $('#clipRem').value = getRems().some((r) => r.id === keepRem) ? keepRem : '';
  $('#clipRemWrap').hidden = $('#clipUse').value !== 'remind';
  $('#clipList').innerHTML = CLIPS.length ? CLIPS.map((c) => {
    const u = useInfo(c.use);
    const rem = c.use === 'remind' && c.reminderId ? getRems().find((r) => r.id === c.reminderId) : null;
    return `<div class="item"><button class="del" type="button" data-play="${esc(c.id)}" aria-label="${L('播放', 'Play')}">▶</button><span class="grow">${esc(c.name)}<small>${u[1]} ${esc(L(u[2], u[3]))}${rem ? L('：', ': ') + esc(rem.label) : ''}</small></span><button class="del" type="button" data-delclip="${esc(c.id)}" aria-label="${L('刪除', 'Delete')}">🗑️</button></div>`;
  }).join('') : `<p class="muted">${L('還沒有錄音。', 'No recordings yet.')}</p>`;
  resetRecUI();
}
$('#clipUse').onchange = () => { $('#clipRemWrap').hidden = $('#clipUse').value !== 'remind'; };
$('#view-voices').addEventListener('click', async (e) => {
  const p = e.target.closest('[data-play]');
  if (p) { const c = CLIPS.find((x) => x.id === p.dataset.play); if (c) playClip(c); return; }
  const d = e.target.closest('[data-delclip]');
  if (!d) return;
  const c = CLIPS.find((x) => x.id === d.dataset.delclip);
  if (!c || !confirm(L(`要刪除「${c.name}」嗎？`, `Delete "${c.name}"?`))) return;
  await dbWrite('clips', (s) => s.delete(c.id));
  await loadClips();
  renderVoices();
});
// 錄音（最多 60 秒）
const REC_MAX = 60;
let recorder = null;
let pendingClip = null;
function resetRecUI() {
  pendingClip = null;
  $('#recActions').hidden = true;
  $('#recBtn').classList.remove('listening');
  $('#recBtn').textContent = L('🔴 按一下開始錄音', '🔴 Tap to start recording');
}
async function startRecording() {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    toast(L('這裡不能直接錄音，可以用「從手機選錄音檔」。', 'Recording isn\'t available here. Use "Choose a recording" instead.'), 5000);
    return;
  }
  stopSpeaking();
  $('#player').pause();
  stopTune();
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch {
    toast(L('需要允許使用麥克風才能錄音。', 'Microphone permission is needed to record.'), 5000);
    return;
  }
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].find((t) => window.MediaRecorder.isTypeSupported?.(t)) || '';
  const mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
  const chunks = [];
  const started = Date.now();
  const me = { mr, timer: null, discard: false };
  recorder = me;
  mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  mr.onstop = () => {
    clearInterval(me.timer);
    stream.getTracks().forEach((t) => t.stop());
    if (recorder === me) recorder = null;
    if (me.discard || !chunks.length) { resetRecUI(); return; }
    $('#recBtn').classList.remove('listening');
    pendingClip = { blob: new Blob(chunks, { type: mr.mimeType || type || 'audio/mp4' }) };
    $('#recBtn').textContent = L('🔴 重新錄一次', '🔴 Record again');
    $('#recActions').hidden = false;
    toast(L('錄好了！先試聽，再按儲存。', 'Recorded! Listen first, then tap Save.'));
  };
  mr.start();
  $('#recBtn').classList.add('listening');
  const tick = () => {
    const s = Math.floor((Date.now() - started) / 1000);
    $('#recBtn').textContent = L(`⏹ 錄好了就點這裡（${s} 秒）`, `⏹ Tap when done (${s}s)`);
    if (s >= REC_MAX && mr.state === 'recording') mr.stop();
  };
  tick();
  me.timer = setInterval(tick, 500);
}
function cancelRecording() {
  if (!recorder) return;
  recorder.discard = true;
  try { recorder.mr.stop(); } catch { /* 忽略 */ }
}
$('#recBtn').onclick = () => {
  if (recorder) { if (recorder.mr.state === 'recording') recorder.mr.stop(); return; }
  startRecording();
};
$('#recPlay').onclick = () => { if (pendingClip) playClip(pendingClip); };
$('#recSave').onclick = async () => {
  if (!pendingClip) return;
  const use = $('#clipUse').value;
  const u = useInfo(use);
  const name = $('#clipName').value.trim() || `${u[1]} ${L(u[2], u[3])}`;
  try {
    const blob = pendingClip.blob;
    const buf = await blob.arrayBuffer();
    await dbWrite('clips', (s) => s.put({ id: 'c' + Date.now(), use, reminderId: use === 'remind' ? $('#clipRem').value : '', name, type: blob.type || 'audio/mp4', buf, added: Date.now() }));
    navigator.storage?.persist?.();
    await loadClips();
    $('#clipName').value = '';
    renderVoices();
    toast(L('錄音存好了 ✅', 'Recording saved ✅'));
  } catch {
    toast(L('存不進去，可能是手機空間不夠。', 'Couldn\'t save it. The phone may be out of space.'), 4500);
  }
};
$('#clipFile').onchange = (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  pendingClip = { blob: f };
  if (!$('#clipName').value.trim()) $('#clipName').value = f.name.replace(/\.[^.]+$/, '');
  $('#recActions').hidden = false;
  toast(L('選好了！先試聽，再按儲存。', 'Got it! Listen first, then tap Save.'));
};

/* ================= 緊急求助 ================= */
enter.sos = () => {
  const lang = isEn() ? 'en' : 'zh';
  const fam = (S.familyPhone || '').replace(/[^\d+]/g, '');
  $('#sosCalls').innerHTML = `<a class="sos-call" href="tel:${esc(S.emergency)}">🚑 ${L('撥打急救電話', 'Call emergency')} ${esc(S.emergency)}<small>${L('救護車', 'Ambulance')}</small></a>`
    + (fam ? `<a class="sos-call family" href="tel:${esc(fam)}">📞 ${L('打給', 'Call ')}${esc(S.familyName || L('家人', 'family'))}<small>${esc(S.familyPhone)}</small></a>` : '');
  const addr = $('#sosAddress');
  addr.hidden = !S.address;
  addr.innerHTML = S.address ? `<small>${L('我家的地址（打電話時照著念）', 'My home address (read this out when calling)')}</small>${esc(S.address)}` : '';
  $('#sosTips').innerHTML = FA.CALL_TIPS[lang].map((t) => `<li>${esc(t)}</li>`).join('');
  $('#sosAid').innerHTML = FA.FIRST_AID[lang].map((a) => `<details class="aid"><summary><span>${a.icon}</span>${esc(a.title)}</summary><div class="body">`
    + `<h4>${L('怎麼看出來', 'Signs')}</h4><ul>${a.signs.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`
    + `<h4>${L('要怎麼做', 'What to do')}</h4><ol>${a.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>`
    + `<h4>${L('注意', 'Important')}</h4><ul class="dont">${a.dont.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`
    + `<button class="btn" type="button" data-read="${a.id}">${L('🔊 讀給我聽', '🔊 Read it to me')}</button></div></details>`).join('');
  const nums = FA.NUMBERS[lang].slice().sort((a, b) => (b.code === S.emergency) - (a.code === S.emergency));
  $('#sosNumbers').innerHTML = nums.map((n) => `<div class="card num-card"><h3>${esc(n.region)}</h3>${n.items.map(([num, what]) => `<a href="tel:${num.replace(/[^\d+]/g, '')}"><b>${esc(num)}</b><span>${esc(what)}</span></a>`).join('')}</div>`).join('');
  $('#sosDisclaimer').textContent = FA.DISCLAIMER[lang];
};
$('#sosAid').onclick = (e) => {
  const b = e.target.closest('[data-read]');
  if (!b) return;
  const a = FA.FIRST_AID[isEn() ? 'en' : 'zh'].find((x) => x.id === b.dataset.read);
  speak([a.title + L('。', '.'), ...a.signs, L('要怎麼做：', 'What to do:'), ...a.steps, L('注意：', 'Important:'), ...a.dont].join(L('', ' ')));
};

/* ================= 使用說明（不需要網路） ================= */
const guide = () => GD.GUIDE[isEn() ? 'en' : 'zh'];
const guideSections = () => guide().groups.flatMap((g) => g.sections);
const guideList = (tag, items) => (items?.length ? `<${tag}>${items.map((x) => `<li>${esc(x)}</li>`).join('')}</${tag}>` : '');
enter.help = (arg) => {
  const g = guide();
  $('#helpIntro').textContent = g.intro;
  $('#helpList').innerHTML = g.groups.map((grp) => `<h2 class="sub">${esc(grp.title)}</h2>` + grp.sections.map((s) => `<details class="aid" id="help-${s.id}"><summary><span>${s.icon}</span>${esc(s.title)}</summary><div class="body">`
    + s.parts.map((p) => (p.h ? `<h4>${esc(p.h)}</h4>` : '') + guideList('ol', p.steps) + guideList('ul', p.tips)).join('')
    + `<div class="row help-acts"><button class="btn" type="button" data-read="${s.id}">${L('🔊 讀給我聽', '🔊 Read it to me')}</button>`
    + (s.go ? `<a class="btn primary" href="${s.go}">${L('👉 打開看看', '👉 Open it')}</a>` : '') + '</div></div></details>').join('')).join('');
  // #/help/remind 這樣的網址，直接打開那一段
  const d = arg && document.getElementById('help-' + arg);
  if (d) {
    d.open = true;
    requestAnimationFrame(() => window.scrollTo(0, d.getBoundingClientRect().top + window.scrollY - $('.topbar').offsetHeight - 12));
  }
};
$('#helpList').onclick = (e) => {
  const b = e.target.closest('[data-read]');
  if (!b) return;
  const s = guideSections().find((x) => x.id === b.dataset.read);
  if (!s) return;
  const lines = [s.title + L('。', '.')];
  for (const p of s.parts) {
    if (p.h) lines.push(p.h + L('：', ':'));
    lines.push(...(p.steps || []), ...(p.tips || []));
  }
  speak(lines.join(L('', ' ')));
};

/* ================= 網路狀態、安裝 ================= */
function updateNet() {
  const on = navigator.onLine;
  const b = $('#netBadge');
  b.textContent = on ? L('在線', 'Online') : L('離線', 'Offline');
  b.classList.toggle('off', !on);
}
window.addEventListener('online', updateNet);
window.addEventListener('offline', updateNet);
$('#netBadge').onclick = () => toast(navigator.onLine
  ? (S.apiKey ? L('有網路：小暖什麼話題都能聊，也能講新聞。', 'Online: Xiao Nuan can talk about anything and read the news.') : L('有網路。家人填好 API 金鑰後，小暖聊天會更聰明，還能講新聞。', 'Online. A Claude API key in Settings makes the chat smarter and adds the news.'))
  : L('沒有網路：聊天、笑話、故事、答題、三餐、音樂照樣能用。', 'Offline: chat, jokes, stories, brain games, meals and music still work.'), 4500);
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; $('#installBtn').hidden = false; });
$('#installBtn').onclick = async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice.catch(() => {});
  deferredInstall = null;
  $('#installBtn').hidden = true;
};
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

/* ================= 啟動 ================= */
applyLook();
applyLang();
route();
setTimeout(checkReminders, 1500);
loadClips().then(() => { if (current === 'home') drawHomeVoice(); if (current === 'voices') renderVoices(); });
