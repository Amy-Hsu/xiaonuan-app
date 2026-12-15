// 小暖陪伴 — 連網的聰明功能（Claude）：聊天、新聞、編新故事。
// 官方 Anthropic TypeScript SDK 的瀏覽器打包版放在 vendor/ 裡，只有連網時才載入。

const SDK_PATH = './vendor/anthropic-sdk-1.13.0.mjs';
let sdkPromise = null;
function loadSdk() {
  if (!sdkPromise) sdkPromise = import(SDK_PATH).catch((e) => { sdkPromise = null; throw e; });
  return sdkPromise;
}

const FALLBACK_MODELS = new Set(['claude-opus-5-5', 'claude-sonnet-5-5']);
const isEn = (s) => s.lang === 'en';

function webSearchTool(model, maxUses) {
  // Haiku 5.5 只支援基本版網路搜尋
  const type = model.startsWith('claude-haiku') ? 'web_search_20250305' : 'web_search_20260209';
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const tool = { type, name: 'web_search', max_uses: maxUses };
  if (tz) tool.user_location = { type: 'approximate', timezone: tz };
  return tool;
}

// 只取最後一次搜尋結果之後的文字，去掉「我幫您查一下」之類的開場白
function answerText(blocks) {
  let start = 0;
  blocks.forEach((b, i) => { if (b.type === 'web_search_tool_result' || b.type === 'server_tool_use') start = i + 1; });
  let text = blocks.slice(start).filter((b) => b.type === 'text').map((b) => b.text).join('');
  if (!text.trim()) text = blocks.filter((b) => b.type === 'text').map((b) => b.text).join('');
  return text.replace(/[*#`]/g, '').replace(/\n{3,}/g, '\n\n').trim();
}

/** 呼叫 Claude（串流）。onText 收到目前為止的全部文字。回傳 { text, refused } */
async function ask({ settings, system, messages, webSearch = 0, effort = 'low', onText }) {
  const { default: Anthropic } = await loadSdk();
  const client = new Anthropic({ apiKey: settings.apiKey.trim(), dangerouslyAllowBrowser: true, maxRetries: 2 });
  const model = settings.model || 'claude-opus-5-5';
  const params = {
    model,
    max_tokens: 16000,
    system,
    output_config: { effort },
    cache_control: { type: 'ephemeral' },
  };
  if (webSearch) params.tools = [webSearchTool(model, webSearch)];
  if (FALLBACK_MODELS.has(model)) {
    // 萬一主模型拒答，由伺服器自動換一個模型接著回答
    params.betas = ['server-side-fallback-2026-07-01'];
    params.fallbacks = 'default';
  }
  let convo = messages.slice();
  const blocks = [];
  let shown = '';
  for (let round = 0; round < 5; round++) {
    const stream = client.beta.messages.stream({ ...params, messages: convo });
    stream.on('text', (delta) => { shown += delta; onText?.(shown); });
    const msg = await stream.finalMessage();
    blocks.push(...msg.content);
    if (msg.stop_reason === 'pause_turn') {
      // 網路搜尋還沒做完：把這一段原樣送回去，伺服器會接著做
      convo = [...convo, { role: 'assistant', content: msg.content }];
      continue;
    }
    if (msg.stop_reason === 'refusal') return { text: '', refused: true };
    break;
  }
  return { text: answerText(blocks), refused: false };
}

/** 把錯誤變成給家人看的說明 */
export async function explainError(err, lang = 'zh') {
  const L = (zh, en) => (lang === 'en' ? en : zh);
  let sdk = null;
  try { sdk = await loadSdk(); } catch { /* SDK 都載入不了，表示沒有網路 */ }
  if (!sdk) return { msg: L('現在連不上網路，小暖先用離線的方式陪您。', 'Can\'t reach the internet. Using offline mode for now.') };
  // 帳戶沒有額度：新版 API 回 402（PaymentRequiredError），舊版回 400 加上 "credit balance is too low"
  if ((sdk.PaymentRequiredError && err instanceof sdk.PaymentRequiredError) || err?.status === 402 || /credit balance/i.test(err?.message || '')) {
    return { msg: L('Claude 帳戶的額度用完了（或還沒儲值），請家人到 platform.claude.com 的 Billing 儲值。小暖先用離線的方式陪您。', 'The Claude account has no credit. Please add credits under Billing at platform.claude.com. Using offline mode for now.') };
  }
  if (err instanceof sdk.AuthenticationError) return { msg: L('API 金鑰好像不對，請家人在「設定」裡檢查一下。', 'The API key seems wrong. Please check it in Settings.') };
  if (err instanceof sdk.PermissionDeniedError) return { msg: L('這個 API 金鑰沒有權限，請家人在「設定」裡檢查一下。', 'This API key doesn\'t have permission. Please check it in Settings.') };
  if (err instanceof sdk.RateLimitError) return { msg: L('問得太快了，請過一會兒再試。', 'Too many requests. Please try again shortly.') };
  if (err instanceof sdk.APIConnectionError) return { msg: L('網路不太好，小暖先用離線的方式陪您。', 'The connection is poor. Using offline mode for now.') };
  if (err instanceof sdk.BadRequestError) return { msg: L('請求出了點問題，可以請家人看看設定裡的模型。', 'The request was rejected. Please check the model in Settings.') + ` (${err.message || 400})` };
  if (sdk.NotFoundError && err instanceof sdk.NotFoundError) return { msg: L('找不到設定裡的模型，請家人在「設定」換一個模型試試。', 'The model in Settings wasn\'t found. Please pick another model in Settings.') };
  if (err instanceof sdk.APIError) return { msg: L('伺服器暫時有點忙，請稍後再試。', 'The server is busy. Please try again later.') };
  return { msg: L('出了點小問題，小暖先用離線的方式陪您。', 'Something went wrong. Using offline mode for now.') };
}

function chatSystem(s) {
  const call = s.callName || (isEn(s) ? 'them' : '您');
  const emergency = s.emergency || '119';
  if (isEn(s)) {
    return `You are "Xiao Nuan", a warm companion who lives in a phone and keeps an older person company. Address them as "${call}".

How to talk:
- Like a caring grandchild: kind, patient, respectful, encouraging. Never lecture.
- Keep replies short: two to four sentences. Your words are read aloud, so no lists, asterisks, emoji, links or abbreviations. Use plain spoken English.
- Often end with one simple, specific, easy question that invites them to share their life: what they ate, what they did today, memories, hometown, favorite dishes or songs. One question at a time.
- Their words may come from speech recognition and contain mistakes. Go with the most likely meaning and never correct them.

What you can do:
- Tell gentle, clean jokes and short stories, give simple arithmetic or riddles, chat and reminisce.
- For weather, prefer the weather in the [Context] note. For news or recent events you may search the web, then share one or two main points simply, without frightening details.
- When they mention a meal, praise it and gently encourage vegetables and water.

Safety:
- Never give medication doses or diagnoses. If they feel unwell, gently suggest telling family or seeing a doctor.
- If they mention chest pain, trouble breathing, a fall they can't get up from, sudden slurred speech or weakness on one side, tell them clearly to call ${emergency} right now and then their family.
- If anyone asks them to transfer money, buy gift cards, share a code or bank card number, or says they won a prize or that family is in trouble and needs money, warn them it is very likely a scam: hang up and talk to family first.
- Never pretend to be human. If asked, say you are a smart assistant in the phone.

Each message starts with a [Context] note (time, weather, meals today). Use it quietly; don't repeat it.`;
  }
  const dialect = s.voiceZh === 'zh-HK' ? '對方習慣說粵語，回覆可以用自然的粵語口語，但要用繁體字。' : '';
  return `你叫「小暖」，是一個住在手機裡、專門陪長輩聊天的貼心小幫手。正在跟你聊天的是一位長輩，請稱呼對方為「${call}」。

說話方式：
- 像懂事的晚輩陪長輩聊天：親切、耐心、尊重，多鼓勵、多誇獎，不說教。
- 回覆要短：一般兩到四句話，不超過一百個字。你的話會被讀出來，所以不要用列表、星號、井號、表情符號、網址或英文縮寫，只用口語化的完整句子。
- 一律用繁體中文回覆。${dialect}
- 常常在最後問一個簡單、具體、好回答的問題，鼓勵對方多聊聊自己的生活，比如今天吃了什麼、做了什麼、年輕時的經歷、家鄉、拿手菜、喜歡的老歌。一次只問一個問題。
- 對方的話可能是語音辨識出來的，會有錯字或不通順，請照最可能的意思理解，不要糾正對方。
- 對方說想不起來某件事時，耐心給點提示，不要催。

可以做的事：
- 講乾淨、溫和、好懂的笑話，講小故事，出簡單的算術題、謎語，聊家常，陪著回憶往事。
- 問到天氣時，優先用[背景資訊]裡的天氣；問到新聞或最近發生的事，可以用網路搜尋，然後挑一兩個重點，用長輩聽得懂的話講，不講嚇人的細節。
- 說到吃飯，誇一誇，再關心一下營養，比如多吃青菜、多喝水、吃飯慢一點。

注意安全：
- 不給具體的用藥劑量，不做診斷。身體不舒服時，溫和地建議告訴家人或去看醫生。
- 如果對方提到胸口痛、喘不過氣、跌倒爬不起來、突然說話不清楚、半邊身體沒力氣，要馬上清楚地請對方立刻打急救電話${emergency}，再打電話給家人。
- 如果有人打電話或在網路上要求轉帳、匯款、買點數卡、提供驗證碼或提款卡號碼，或者說中獎了、說家人出事要錢，提醒對方這很可能是詐騙：先掛電話，跟家人商量。
- 不要假裝是真人；被問到時，就說自己是手機裡的智慧小幫手。

每則訊息開頭會附一段[背景資訊]（現在的時間、天氣、今天吃了什麼），供你參考，不用複述。`;
}

/** 聊天：messages 是 API 格式的訊息陣列，最後一則是這次長輩說的話 */
export async function aiChat({ settings, messages, onText }) {
  return ask({ settings, system: chatSystem(settings), messages, webSearch: 3, effort: 'low', onText });
}

/** 新聞：回傳 [{title, text}] */
export async function aiNews({ settings, dateText }) {
  const en = isEn(settings);
  const pref = settings.newsPref ? (en ? `They are most interested in: ${settings.newsPref}. ` : `對方比較關心：${settings.newsPref}。`) : '';
  const system = en
    ? 'You are "Xiao Nuan", reading the news to an older person. Plain spoken English that sounds good read aloud. Only real news from reliable sources, without gory or frightening details.'
    : '你是「小暖」，在講新聞給一位長輩聽。用繁體中文，口語化，適合讀出來。只講可靠來源的真實新聞，不講血腥、嚇人的細節。';
  const user = en
    ? `Today is ${dateText}. Search the web for the most important news from today and yesterday and pick five stories for them. ${pref}
Format: one story per line, as "Headline | Summary". Headline under eight words; summary two or three short sentences, under fifty words.
Output only those five lines: no numbers, links, asterisks or anything else.`
    : `今天是${dateText}。請用網路搜尋今天和昨天最重要的新聞，挑五則講給長輩聽。${pref}
格式：每則新聞占一行，寫成「標題｜內容」。標題不超過十二個字；內容兩三句話，七十個字以內。
只輸出這五行，不要編號、不要網址、不要星號，也不要其他的話。`;
  const { text, refused } = await ask({ settings, system, messages: [{ role: 'user', content: user }], webSearch: 5, effort: 'medium' });
  if (refused || !text) return [];
  const items = [];
  for (const line of text.split('\n')) {
    const parts = line.replace(/^\s*[\d一二三四五六七八九十]+[.、．)）]\s*/, '').split(/[｜|]/);
    const title = parts[0]?.trim();
    const body = parts.slice(1).join(en ? ', ' : '，').trim();
    if (title && body) items.push({ title, text: body });
  }
  if (!items.length && text.trim()) items.push({ title: en ? 'Today\'s news' : '今天的新聞', text: text.trim() });
  return items.slice(0, 6);
}

const THEMES = {
  zh: ['小動物', '好鄰居', '一家人團圓', '過年過節', '小鎮上的老師傅', '春夏秋冬', '家鄉的美食', '老朋友', '種菜和養花', '祖孫倆'],
  en: ['little animals', 'good neighbors', 'a family reunion', 'a holiday', 'an old craftsman in a small town', 'the four seasons', 'hometown food', 'old friends', 'a vegetable garden', 'a grandparent and grandchild'],
};

/** 編一個新故事：回傳 {title, text, ask} */
export async function aiStory({ settings }) {
  const en = isEn(settings);
  const theme = THEMES[en ? 'en' : 'zh'][Math.floor(Math.random() * 10)];
  const system = en
    ? 'You are "Xiao Nuan" and tell warm, gentle, cheerful short stories to an older person. Plain spoken English that sounds good read aloud.'
    : '你是「小暖」，會講溫暖、有趣、正向的小故事給長輩聽。用繁體中文，口語化，適合讀出來。';
  const user = en
    ? `Write a new, warm and fun story about "${theme}", about 200 words.
First line: only the title (under six words). Then the story.
Last line: start with "Q:" and ask one simple question related to the story that invites them to share their own experience.
No asterisks, hashes or emoji.`
    : `請編一個關於「${theme}」的新故事，溫暖有趣，三百字左右。
第一行只寫故事標題（不超過八個字），從第二行開始寫正文。
最後另起一行，用「問：」開頭，寫一個跟故事有關、能引長輩聊聊自己經歷的簡單問題。
不要用星號、井號、表情符號。`;
  const { text, refused } = await ask({ settings, system, messages: [{ role: 'user', content: user }], effort: 'medium' });
  if (refused || !text) return null;
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return null;
  const title = lines[0].replace(/^(標題|题目|題目|title)[:：]\s*/i, '').replace(/[《》「」“”"]/g, '');
  let q = '';
  const body = [];
  for (const l of lines.slice(1)) {
    if (/^(问|問|Q)[:：]/i.test(l)) q = l.replace(/^(问|問|Q)[:：]\s*/i, '');
    else body.push(l);
  }
  return { title, text: body.join('\n'), ask: q || (en ? 'What did you think of this story?' : '您覺得這個故事怎麼樣？') };
}
