// 小暖陪伴 — 緊急電話和急救步驟（一般民眾急救常識，依紅十字會、美國心臟協會和台灣公開衛教資料整理）
// 這些資料不需要網路。

export const NUMBERS = {
  zh: [
    { region: '台灣', code: '119', items: [['119', '救護車、消防'], ['110', '警察'], ['112', '手機緊急求救（沒有 SIM 卡或沒訊號時也可以試）'], ['165', '反詐騙諮詢專線']] },
    { region: '香港', code: '999', items: [['999', '救護車、警察、消防'], ['112', '手機緊急求救'], ['18222', '防騙易熱線']] },
    { region: '中國大陸', code: '120', items: [['120', '救護車'], ['110', '警察'], ['119', '消防'], ['96110', '反詐騙預警專線']] },
    { region: '美國、加拿大', code: '911', items: [['911', '救護車、警察、消防（可以要求中文翻譯：說 “Mandarin” 或 “Cantonese”）'], ['988', '心理危機求助專線'], ['1-800-222-1222', '中毒諮詢（美國）']] },
  ],
  en: [
    { region: 'Taiwan', code: '119', items: [['119', 'Ambulance and fire'], ['110', 'Police'], ['112', 'Mobile emergency (try it even without a SIM card or signal)'], ['165', 'Anti-fraud hotline']] },
    { region: 'Hong Kong', code: '999', items: [['999', 'Ambulance, police and fire'], ['112', 'Mobile emergency'], ['18222', 'Anti-Scam Helpline']] },
    { region: 'Mainland China', code: '120', items: [['120', 'Ambulance'], ['110', 'Police'], ['119', 'Fire'], ['96110', 'Anti-fraud warning line']] },
    { region: 'USA and Canada', code: '911', items: [['911', 'Ambulance, police and fire (say "Mandarin" or "Cantonese" to get an interpreter)'], ['988', 'Suicide and crisis lifeline'], ['1-800-222-1222', 'Poison control (US)']] },
  ],
};

export const CALL_TIPS = {
  zh: ['先說地址：在哪裡（可以照著下面的地址念）。', '說發生了什麼事，例如「我先生突然講話不清楚」。', '說病人幾歲、叫不叫得醒、有沒有在呼吸。', '不要先掛電話，照著接線員說的做。'],
  en: ['Say the address first (you can read it from below).', 'Say what happened, e.g. "my husband suddenly can\'t speak clearly".', 'Say their age, whether they respond, and whether they are breathing.', 'Don\'t hang up first. Do what the dispatcher tells you.'],
};

export const FIRST_AID = {
  zh: [
    {
      id: 'stroke', icon: '🧠', title: '中風',
      signs: ['記住「臉、手、說話、時間」：', '臉：請他笑一笑，嘴角歪一邊。', '手：請他兩手平舉，一隻手沒力垂下來。', '說話：口齒不清、說不出話、聽不懂別人說話。', '時間：只要有一項，馬上打急救電話！'],
      steps: ['馬上打急救電話，說「可能是中風」。', '記下開始不舒服的時間，告訴醫護人員。越早治療越好。', '讓他躺下或坐好，頭和肩膀稍微墊高；鬆開太緊的衣服。', '如果他想吐或叫不醒但還在呼吸，讓他側躺，免得嗆到。', '一直陪在旁邊，等救護車來。'],
      dont: ['不要給他吃東西、喝水或吃藥（包括阿斯匹靈），可能會嗆到，也可能是腦出血。', '不要自己開車送，等救護車。'],
    },
    {
      id: 'heart', icon: '❤️', title: '心臟病發（心肌梗塞）',
      signs: ['胸口痛、悶、像被壓住，超過幾分鐘，或停了又來。', '痛可能跑到手臂、背、脖子或下巴。', '喘不過氣、冒冷汗、想吐、頭暈。', '老人家有時只有喘、很累或胃不舒服，也要小心。'],
      steps: ['馬上打急救電話。不要自己開車去醫院。', '停下所有動作，坐下休息，鬆開衣服。', '如果醫生開過舌下含的藥（耐絞寧、硝化甘油），照醫生交代使用。', '阿斯匹靈只有在醫生交代過、或接線員在電話裡要您吃時才吃。', '如果他倒下、叫不醒、沒有正常呼吸：馬上做 CPR（看下面「叫叫CD」），有 AED 就拿來用。'],
      dont: ['不要讓他一個人待著。', '不要等「看看會不會好」，馬上打電話。'],
    },
    {
      id: 'choke', icon: '😮', title: '噎到（東西卡住喉嚨）',
      signs: ['突然不能說話、咳不出來、不能呼吸。', '兩手抓著脖子，臉色發紫。', '如果還能用力咳嗽、能說話：讓他繼續用力咳，不要拍、不要灌水。'],
      steps: ['請旁邊的人打急救電話。', '哈姆立克法：站到他背後，兩手環抱他的腰。', '一手握拳，拳頭的大拇指那面放在肚臍上方、肋骨下面。', '另一隻手抓住拳頭，快速用力往裡、往上壓。', '一直壓，直到東西吐出來，或他昏倒。', '如果他昏倒：讓他平躺，打急救電話，開始做 CPR。看到嘴裡有東西才拿出來。', '自己一個人噎到：用自己的拳頭往肚子裡上方壓，或把上腹部用力壓在椅背、桌邊上。'],
      dont: ['不要用手指在嘴裡亂挖，會把東西推得更深。', '東西吐出來以後，也要去看醫生檢查。'],
    },
    {
      id: 'cpr', icon: '🫀', title: 'CPR：叫叫CD',
      signs: ['用在：人倒下、叫不醒、沒有呼吸或只有像嘆氣一樣的呼吸。'],
      steps: ['叫：拍拍肩膀，大聲叫他，確認叫不叫得醒。', '叫：大聲求救，打急救電話（開擴音），請人去拿 AED。', 'C 壓胸：兩手疊在一起，放在胸口正中間，手肘打直，用力壓、快快壓。每分鐘 100 到 120 下，胸口壓下 5 公分左右，每下都讓胸口彈回來。', '不要停，一直壓到救護人員來，或他開始動、開始正常呼吸。累了換人壓。', 'D 電擊：AED 來了就打開，照著機器的聲音一步一步做。'],
      dont: ['不會人工呼吸也沒關係，只壓胸就很有用。', '不要怕做錯，什麼都不做才是最危險的。'],
    },
  ],
  en: [
    {
      id: 'stroke', icon: '🧠', title: 'Stroke',
      signs: ['Remember FAST:', 'Face: ask them to smile. One side of the mouth droops.', 'Arms: ask them to raise both arms. One arm drifts down.', 'Speech: slurred, can\'t speak, or can\'t understand.', 'Time: if you see any one of these, call emergency right away!'],
      steps: ['Call emergency now and say "possible stroke".', 'Note the time it started and tell the paramedics. Faster treatment is better.', 'Help them lie down or sit, with head and shoulders slightly raised. Loosen tight clothes.', 'If they vomit, or don\'t respond but are breathing, turn them on their side so they don\'t choke.', 'Stay with them until help arrives.'],
      dont: ['Don\'t give food, water or medicine, including aspirin. They may choke, or it may be a bleed in the brain.', 'Don\'t drive them yourself. Wait for the ambulance.'],
    },
    {
      id: 'heart', icon: '❤️', title: 'Heart attack',
      signs: ['Chest pain, pressure or tightness lasting more than a few minutes, or coming and going.', 'Pain spreading to an arm, the back, neck or jaw.', 'Short of breath, cold sweat, nausea, dizziness.', 'Older people may only feel breathless, very tired or have an upset stomach.'],
      steps: ['Call emergency now. Don\'t drive to the hospital yourself.', 'Stop everything, sit down and rest. Loosen clothing.', 'If a doctor prescribed nitroglycerin, use it as the doctor said.', 'Take aspirin only if a doctor told you to before, or the dispatcher tells you to on the phone.', 'If they collapse, don\'t respond and aren\'t breathing normally: start CPR (see below) and use an AED if there is one.'],
      dont: ['Don\'t leave them alone.', 'Don\'t "wait and see". Call straight away.'],
    },
    {
      id: 'choke', icon: '😮', title: 'Choking',
      signs: ['Suddenly can\'t speak, cough or breathe.', 'Hands at the throat, face turning blue.', 'If they can still cough hard or talk, let them keep coughing. Don\'t slap them or give water.'],
      steps: ['Have someone call emergency.', 'Abdominal thrusts (Heimlich): stand behind them and wrap your arms around their waist.', 'Make a fist and put the thumb side just above the belly button, below the ribs.', 'Grab the fist with your other hand and pull sharply in and up.', 'Repeat until the object comes out or they pass out.', 'If they pass out: lay them on their back, call emergency and start CPR. Only remove an object you can see in the mouth.', 'Choking when alone: thrust your own fist in and up, or press your upper belly hard against the back of a chair or a table edge.'],
      dont: ['Don\'t sweep blindly inside the mouth. It can push the object deeper.', 'See a doctor afterwards, even if it came out.'],
    },
    {
      id: 'cpr', icon: '🫀', title: 'CPR (hands-only)',
      signs: ['Use it when someone has collapsed, doesn\'t respond, and isn\'t breathing or is only gasping.'],
      steps: ['Check: tap their shoulders and shout to see if they respond.', 'Call: shout for help, call emergency on speakerphone, and send someone for an AED.', 'Push: put one hand on top of the other in the center of the chest, arms straight. Push hard and fast, 100 to 120 times a minute, about 5 cm (2 inches) deep, letting the chest come back up each time.', 'Don\'t stop until paramedics take over or they start moving and breathing normally. Swap with someone when tired.', 'AED: when it arrives, turn it on and follow its voice instructions.'],
      dont: ['You don\'t need to give rescue breaths. Chest compressions alone help a lot.', 'Don\'t be afraid of doing it wrong. Doing nothing is the most dangerous thing.'],
    },
  ],
};

export const DISCLAIMER = {
  zh: '這些是一般急救常識，不能代替醫生和急救人員。有疑問就先打急救電話，照接線員的指示做。',
  en: 'This is general first-aid information and does not replace doctors or paramedics. When in doubt, call emergency and follow the dispatcher\'s instructions.',
};
