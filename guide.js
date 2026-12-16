// 小暖陪伴 — App 裡的「❓ 使用說明」頁。不需要網路。
// 每一段：icon、title、parts（h 小標題、steps 照順序做、tips 小提醒），go 是「打開看看」要去的頁面。

export const GUIDE = {
  zh: {
    intro: '點一個題目就會打開。再點「🔊 讀給我聽」，小暖會念給您聽。這一頁沒有網路也能看。',
    groups: [
      {
        title: '怎麼用',
        sections: [
          {
            id: 'about', icon: '🌟', title: '小暖是什麼',
            parts: [{
              tips: [
                '小暖是住在手機裡的小幫手，陪您聊天、講笑話、講故事、動動腦、記三餐，還會提醒您吃藥。',
                '不用花錢，不用帳號。大部分功能沒有網路也能用。',
                '每一頁左上角的「‹ 回首頁」，都能回到首頁。',
                '小暖在念的時候，下面會出現「🔇 停止朗讀」，點了就停。',
                '右上角的「在線」或「離線」，告訴您現在有沒有網路。點一下，小暖會說明現在能用什麼。',
                '首頁最下面的「🌐 中文 / English」可以換成英文，再點一次就換回中文。',
              ],
            }],
          },
          {
            id: 'chat', icon: '💬', title: '聊聊天', go: '#/chat',
            parts: [
              {
                steps: [
                  '點綠色的「🎤 點我說話」，按鈕會變成「我在聽」。',
                  '說完話，再點一下按鈕，小暖就會回答，也會念出來。',
                  '也可以在框框裡打字，再點「傳送」。',
                ],
              },
              {
                tips: [
                  '聊天不用錢，什麼都不用填就能聊。',
                  '下面有快捷按鈕：講個笑話、今天天氣、考考我、我吃了。',
                  '每句回答下面的「🔊 再聽一遍」，可以再聽一次。',
                  '跟小暖說吃了什麼，例如「我中午吃了牛肉麵」，會自動記到「記三餐」。',
                  '說到胸口痛、喘不過氣、跌倒、噎到或救命，小暖會馬上請您打急救電話。',
                  '有人叫您匯款、轉帳、說驗證碼，或說您中獎了，小暖會提醒您這很可能是詐騙。',
                  '話筒不能用的時候，點一下打字的框框，用手機鍵盤上的 🎤 說話。',
                ],
              },
            ],
          },
          {
            id: 'joke', icon: '😄', title: '講笑話', go: '#/joke',
            parts: [{
              tips: [
                '打開就講一個笑話。',
                '點「😄 再來一個」再聽一個，點「🔊 再聽一遍」重聽。',
              ],
            }],
          },
          {
            id: 'quiz', icon: '🧠', title: '動動腦', go: '#/quiz',
            parts: [
              {
                steps: [
                  '在「題目」選一種：樣樣都來、算一算、猜謎語、腦筋急轉彎、古詩和常識，或記憶力。',
                  '點「開始答題」。小暖先把題目念完，才開始倒數計時。',
                  '點您覺得對的答案。答對了，小暖講一個笑話當獎勵。答錯了也沒關係，小暖會告訴您正確答案。',
                  '點「下一題」繼續。',
                ],
              },
              {
                tips: [
                  '「今天答對」會數今天答對幾題，每天重新算。',
                  '想要時間長一點，請家人在設定裡改「每題答題時間」。',
                ],
              },
            ],
          },
          {
            id: 'story', icon: '📖', title: '聽故事', go: '#/story',
            parts: [
              {
                steps: [
                  '選一個故事，小暖會念給您聽。',
                  '故事最後有一個「想一想」的問題。點「💬 跟小暖聊聊」，就能跟小暖聊這個問題。',
                ],
              },
              {
                tips: [
                  '「🔊 再聽一遍」重聽，「📚 換一個故事」回到故事清單。',
                  '「✨ 讓小暖編個新故事」要有網路，還要家人在設定裡填好金鑰。',
                ],
              },
            ],
          },
          {
            id: 'meals', icon: '🍚', title: '記三餐', go: '#/meals',
            parts: [
              {
                steps: [
                  '點早餐、午餐或晚餐旁邊的「記一記」。',
                  '打字，或點「🎤 點我說話」說吃了什麼，再點「儲存」。',
                ],
              },
              {
                tips: [
                  '記錯了，點「改一改」。',
                  '「考考記性」會問您昨天吃了什麼。先想一想、說出來，再點「👀 看答案」。',
                  '下面可以看最近七天吃了什麼。',
                ],
              },
            ],
          },
          {
            id: 'weather', icon: '⛅', title: '看天氣', go: '#/weather',
            parts: [{
              tips: [
                '要先請家人在設定裡填「所在城市」。',
                '打開就會念今天的天氣，還會提醒要不要加衣服、帶雨傘。',
                '「🔊 讀給我聽」再念一次，「🔄 重新整理」重新查。',
                '沒有網路的時候，會顯示之前查到的天氣。',
              ],
            }],
          },
          {
            id: 'news', icon: '📰', title: '聽新聞', go: '#/news',
            parts: [{
              tips: [
                '要有網路，還要家人在設定裡填好金鑰。',
                '點「📰 看今天的新聞」，小暖會找五則新聞念給您聽。',
                '「🔊 讀這則」念一則，「🔊 全部讀一遍」全部念。',
              ],
            }],
          },
          {
            id: 'music', icon: '🎵', title: '聽音樂', go: '#/music',
            parts: [{
              tips: [
                '點「➕ 加入音樂」，從手機裡選歌、戲曲或評書。加好以後，沒有網路也能聽。',
                '點歌名就播放。⏮ 是上一首，▶ 是播放或暫停，⏭ 是下一首。',
                '「內建小曲」有小星星、兩隻老虎和歡樂頌。',
              ],
            }],
          },
          {
            id: 'remind', icon: '⏰', title: '提醒吃藥、散步', go: '#/remind',
            parts: [
              {
                steps: [
                  '在「加一個提醒」下面，點吃藥、熱敷眼睛、出去散步、喝杯水、量血壓、做伸展操、打電話給家人，或其他。',
                  '設好時間和要做什麼，備註可以不填，再點「儲存」。',
                  '時間到了，小暖會「叮咚」一聲，跳出大卡片，把提醒念出來。',
                  '做完了點「✅ 做好了」。想等一下，就點「⏰ 10 分鐘後再提醒我」。',
                ],
              },
              {
                tips: [
                  '提醒每天都會重複。要改或刪掉，點旁邊的 ✏️。',
                  '很重要：小暖要開著，才會跳出提醒。一定要準時響的，請家人用「📅 加到手機行事曆」，或在手機的「時鐘」設鬧鐘。',
                ],
              },
            ],
          },
          {
            id: 'voices', icon: '🎙️', title: '家人的聲音', go: '#/voices',
            parts: [
              {
                tips: [
                  '手機不會說客家話和台語，所以家人可以錄自己的聲音，小暖會在對的時候播出來。',
                  '首頁的 💌 卡片，會播家人的問候和留言。',
                ],
              },
              {
                h: '家人怎麼錄',
                steps: [
                  '點「錄一段新的（家人用）」。',
                  '選什麼時候播：想聽就聽的留言、每天的問候、提醒的時候、答對的時候，或答錯的時候。',
                  '填名字，例如「女兒說早安（客家話）」。',
                  '點「🔴 按一下開始錄音」，說完點「錄好了就點這裡」。最多六十秒。',
                  '點「▶ 試聽」，再點「💾 儲存」。',
                ],
              },
              {
                tips: ['也可以在自己的手機錄好，用 LINE 傳過來，存到手機，再點「📁 從手機選錄音檔」。'],
              },
            ],
          },
          {
            id: 'sos', icon: '🆘', title: '緊急求助', go: '#/sos',
            parts: [{
              tips: [
                '首頁紅色的「🆘 緊急求助」。',
                '紅色的「🚑 撥打急救電話」一按就打。綠色的按鈕打給家人。',
                '打電話時，先說地址，再說發生了什麼事。不要先掛電話。',
                '裡面有中風、心臟病發、噎到和 CPR 的急救步驟，點「🔊 讀給我聽」會念出來。',
                '這是一般急救常識，不能代替醫生。建議全家人一起先看一遍。',
              ],
            }],
          },
          {
            id: 'tips', icon: '💡', title: '小提醒',
            parts: [{
              tips: [
                '先學會三個：小暖的圖示、綠色的「🎤 點我說話」、紅色的「🆘 緊急求助」。',
                '聲音太小，就把手機音量調大，也可以接藍牙喇叭。',
                '打開小暖以後，先點一下螢幕，手機才會讓小暖出聲音。',
                '字太小，請家人在設定裡選「特大」。小暖講太快，就選「慢」。',
              ],
            }],
          },
          {
            id: 'trouble', icon: '🔧', title: '遇到問題怎麼辦',
            parts: [{
              tips: [
                '沒有聲音：把音量調大，iPhone 不要開靜音。',
                '「🎤 點我說話」不能用：說話通常要有網路，手機問麥克風時要點「允許」。也可以用鍵盤上的 🎤。',
                '提醒沒有跳出來：小暖要開著才會提醒。請家人用手機的行事曆或時鐘鬧鐘。',
                '天氣找不到城市：換個寫法試試，例如加「市」，或寫英文名字。',
                '新聞或編新故事說要金鑰：沒有金鑰時就是這樣，聊天和其他功能照常能用。',
                '看起來沒有更新：連著網路，把小暖關掉再打開，有時要兩次。',
              ],
            }],
          },
        ],
      },
      {
        title: '給家人看的',
        sections: [
          {
            id: 'install', icon: '📲', title: '裝到手機上',
            parts: [
              {
                h: 'iPhone、iPad',
                steps: [
                  '用 Safari 打開網址：amy-hsu.github.io/xiaonuan-app',
                  '點「分享」按鈕，就是方框上面有往上的箭頭。新的 iPhone 要先點網址列旁邊的「⋯」。',
                  '往下滑，點「加入主畫面」，再點「加入」。',
                ],
              },
              {
                h: 'Android 手機、平板',
                steps: [
                  '用 Chrome 打開網址：amy-hsu.github.io/xiaonuan-app',
                  '點小暖首頁的「📲 安裝到手機桌面」，或點右上角的「⋮」，選「安裝應用程式」或「加到主畫面」。',
                ],
              },
              {
                h: '要注意',
                tips: [
                  '從 LINE 點開網址的話，要先選用 Safari 或 Chrome 打開，才能裝。',
                  '裝好以後，連著網路打開一次，以後沒有網路也能用。',
                  '以後都從手機桌面上的橘色笑臉「小暖」打開。',
                  'iPhone 刪掉小暖的圖示，裡面存的設定、提醒、三餐、音樂和錄音也會一起不見。',
                ],
              },
            ],
          },
          {
            id: 'settings', icon: '⚙️', title: '第一次設定', go: '#/settings',
            parts: [
              {
                steps: [
                  '首頁最下面點「⚙️ 設定（請家人幫忙）」。',
                  '填「小暖怎麼稱呼長輩」，例如奶奶、媽媽、爸爸。',
                  '填「所在城市」，例如台北，或點「📍 用手機定位」，才看得到天氣。',
                  '填「家人電話」和「家裡地址」，確認「急救電話」是對的：台灣 119，香港 999，大陸 120，美國和加拿大 911。',
                  '最後一定要點最下面的「💾 儲存設定」。',
                ],
              },
              {
                tips: [
                  '口音可以選國語（台灣）、粵語（香港）或普通話（大陸）。',
                  '「Claude API 金鑰」可以不填，不填也能聊天。',
                ],
              },
            ],
          },
          {
            id: 'free', icon: '💰', title: '要花錢嗎？',
            parts: [{
              tips: [
                '不用。小暖是免費的，不用下載 App、不用註冊、不用密碼。',
                '聊天不用錢。什麼都不填，小暖也會陪您聊三餐、身體和心情，有急事時會馬上請您打電話求救。',
                '不用訂閱 Claude。笑話、動動腦、故事、三餐、天氣、音樂、提醒、家人的聲音和緊急求助，也都免費。',
                '家人想讓小暖更聰明，什麼話題都聽得懂，還能聽新聞、編新故事，可以在設定填「Claude API 金鑰」。',
                '金鑰要先儲值，按用量付費，跟 Claude 的月費方案是兩回事。不填也完全沒關係。',
                '用金鑰的話，設定裡的「模型」選「Claude Haiku 5.5」最省錢。',
              ],
            }],
          },
          {
            id: 'privacy', icon: '🔒', title: '隱私',
            parts: [{
              tips: [
                '設定、聊天紀錄、三餐、提醒、音樂和錄音，都只存在這支手機裡。',
                '查天氣時，會把城市名稱傳給免費的天氣服務。',
                '有填金鑰時，聊天內容會傳給 Claude 來回答。',
              ],
            }],
          },
        ],
      },
    ],
  },

  en: {
    intro: 'Tap a topic to open it. Tap "🔊 Read it to me" and Xiao Nuan reads it aloud. This page works without internet.',
    groups: [
      {
        title: 'How to use',
        sections: [
          {
            id: 'about', icon: '🌟', title: 'What Xiao Nuan is',
            parts: [{
              tips: [
                'Xiao Nuan is a helper in your phone. It chats with you, tells jokes and stories, plays brain games, keeps a meal diary and reminds you to take your medicine.',
                'It\'s free and needs no account. Most of it works without internet.',
                '"‹ Home" at the top left of every screen goes back to the home screen.',
                'While Xiao Nuan is reading, a "🔇 Stop reading" button appears at the bottom. Tap it to stop.',
                '"Online" or "Offline" at the top right shows whether there is internet. Tap it to hear what works right now.',
                '"🌐 中文 / English" at the bottom of the home screen switches between Chinese and English.',
              ],
            }],
          },
          {
            id: 'chat', icon: '💬', title: 'Chat', go: '#/chat',
            parts: [
              {
                steps: [
                  'Tap the green "🎤 Tap to talk". It changes to "Listening".',
                  'When you finish talking, tap it again. Xiao Nuan answers and reads the answer aloud.',
                  'You can also type in the box and tap "Send".',
                ],
              },
              {
                tips: [
                  'Chatting is free. Nothing needs to be set up.',
                  'Quick buttons at the bottom: A joke, Weather, Quiz me, I ate.',
                  '"🔊 Hear again" under each answer plays it again.',
                  'Tell Xiao Nuan what you ate, like "For lunch I had noodles", and it goes into the meal diary.',
                  'If you mention chest pain, trouble breathing, a fall, choking or "help me", Xiao Nuan tells you to call the emergency number right away.',
                  'If someone asks you to send money, buy gift cards or read out a code, or says you won a prize, Xiao Nuan warns you it is probably a scam.',
                  'If the microphone button doesn\'t work, tap the text box and use the 🎤 key on the keyboard.',
                ],
              },
            ],
          },
          {
            id: 'joke', icon: '😄', title: 'Jokes', go: '#/joke',
            parts: [{
              tips: [
                'Opening the page tells a joke.',
                '"😄 Another one" tells another. "🔊 Hear it again" repeats it.',
              ],
            }],
          },
          {
            id: 'quiz', icon: '🧠', title: 'Brain games', go: '#/quiz',
            parts: [
              {
                steps: [
                  'Under "Type", pick one: A bit of everything, Arithmetic, Riddles, Brain teasers, Did you know, or Memory.',
                  'Tap "Start". Xiao Nuan reads the question first, then the timer starts.',
                  'Tap the answer you think is right. Get it right and Xiao Nuan tells you a joke. If it\'s wrong, that\'s fine: Xiao Nuan tells you the answer.',
                  'Tap "Next" to keep going.',
                ],
              },
              {
                tips: [
                  '"Correct today" counts today\'s right answers and starts again each day.',
                  'For more time per question, ask family to change "Time per question" in Settings.',
                ],
              },
            ],
          },
          {
            id: 'story', icon: '📖', title: 'Stories', go: '#/story',
            parts: [
              {
                steps: [
                  'Pick a story and Xiao Nuan reads it to you.',
                  'The story ends with a question. Tap "💬 Talk about it" to chat about it.',
                ],
              },
              {
                tips: [
                  '"🔊 Hear it again" reads it again. "📚 Pick another story" goes back to the list.',
                  '"✨ Ask Xiao Nuan for a new story" needs internet and a Claude API key in Settings.',
                ],
              },
            ],
          },
          {
            id: 'meals', icon: '🍚', title: 'Meals', go: '#/meals',
            parts: [
              {
                steps: [
                  'Tap "Write it" next to breakfast, lunch or dinner.',
                  'Type, or tap "🎤 Tap to talk" and say what you ate. Then tap "Save".',
                ],
              },
              {
                tips: [
                  'To fix a meal, tap "Change".',
                  '"Memory check" asks what you ate yesterday. Think, say it out loud, then tap "👀 Show answer".',
                  'Below that are the meals from the last seven days.',
                ],
              },
            ],
          },
          {
            id: 'weather', icon: '⛅', title: 'Weather', go: '#/weather',
            parts: [{
              tips: [
                'First ask family to enter a city in Settings.',
                'Opening the page reads today\'s weather, with a tip about a coat or an umbrella.',
                '"🔊 Read it to me" reads it again. "🔄 Refresh" checks again.',
                'Without internet, it shows the last weather it found.',
              ],
            }],
          },
          {
            id: 'news', icon: '📰', title: 'News', go: '#/news',
            parts: [{
              tips: [
                'Needs internet and a Claude API key in Settings.',
                'Tap "📰 Get today\'s news" and Xiao Nuan finds five stories and reads them to you.',
                '"🔊 Read this one" reads one story. "🔊 Read all of it" reads them all.',
              ],
            }],
          },
          {
            id: 'music', icon: '🎵', title: 'Music', go: '#/music',
            parts: [{
              tips: [
                'Tap "➕ Add music" and pick songs, opera or audiobooks from the phone. Once added, they play without internet.',
                'Tap a song to play it. ⏮ is previous, ▶ is play or pause, ⏭ is next.',
                'The built-in tunes are Twinkle Twinkle Little Star, Frère Jacques and Ode to Joy.',
              ],
            }],
          },
          {
            id: 'remind', icon: '⏰', title: 'Reminders', go: '#/remind',
            parts: [
              {
                steps: [
                  'Under "Add a reminder", tap Take medicine, Warm compress on the eyes, Go for a walk, Drink a glass of water, Check blood pressure, Do some stretches, Call the family, or Other.',
                  'Set the time and what to do. The note is optional. Tap "Save".',
                  'At the time, Xiao Nuan chimes, shows a big card and reads the reminder aloud.',
                  'When it\'s done, tap "✅ Done". To wait a little, tap "⏰ Remind me in 10 minutes".',
                ],
              },
              {
                tips: [
                  'Reminders repeat every day. Tap ✏️ to change or delete one.',
                  'Important: reminders only pop up while Xiao Nuan is open. For alarms that must ring, ask family to use "📅 Add to the phone\'s calendar", or set an alarm in the phone\'s Clock app.',
                ],
              },
            ],
          },
          {
            id: 'voices', icon: '🎙️', title: 'Family voices', go: '#/voices',
            parts: [
              {
                tips: [
                  'Phones can\'t speak Hakka or Taiwanese, so family can record their own voices, and Xiao Nuan plays them at the right moments.',
                  'The 💌 card on the home screen plays family greetings and messages.',
                ],
              },
              {
                h: 'How family records',
                steps: [
                  'Tap "Record a new one (for family)".',
                  'Choose when it plays: a message for any time, a daily greeting, with a reminder, after a right answer, or after a wrong answer.',
                  'Give it a name, like "Amy says good morning (Hakka)".',
                  'Tap "🔴 Tap to start recording", talk, then tap "Tap when done". Up to 60 seconds.',
                  'Tap "▶ Listen", then "💾 Save".',
                ],
              },
              {
                tips: ['You can also record on your own phone, send the file over LINE, save it on their phone, and add it with "📁 Choose a recording from this phone".'],
              },
            ],
          },
          {
            id: 'sos', icon: '🆘', title: 'Emergency help', go: '#/sos',
            parts: [{
              tips: [
                'The red "🆘 Emergency help" button on the home screen.',
                'The red "🚑 Call emergency" button calls in one tap. The green button calls family.',
                'When you call, say the address first, then what happened. Don\'t hang up first.',
                'It has first-aid steps for stroke, heart attack, choking and CPR. Tap "🔊 Read it to me" to hear them.',
                'This is general first-aid information and doesn\'t replace doctors. Read it through together once.',
              ],
            }],
          },
          {
            id: 'tips', icon: '💡', title: 'Tips',
            parts: [{
              tips: [
                'Learn three things first: the Xiao Nuan icon, the green "🎤 Tap to talk" and the red "🆘 Emergency help".',
                'If it\'s too quiet, turn up the volume. A Bluetooth speaker also works.',
                'After opening Xiao Nuan, tap the screen once. Phones only allow sound after a tap.',
                'If the text is too small, choose "Extra large" in Settings. If Xiao Nuan talks too fast, choose "Slow".',
              ],
            }],
          },
          {
            id: 'trouble', icon: '🔧', title: 'If something goes wrong',
            parts: [{
              tips: [
                'No sound: turn up the volume, and make sure an iPhone isn\'t on silent.',
                '"🎤 Tap to talk" doesn\'t work: talking usually needs internet. Tap "Allow" when the phone asks about the microphone, or use the 🎤 key on the keyboard.',
                'A reminder didn\'t pop up: Xiao Nuan must be open. Use the phone\'s calendar or Clock alarms.',
                'The weather can\'t find the city: try another spelling, such as the English name.',
                'News or new stories ask for a key: that\'s normal without a key. Chat and everything else still work.',
                'It looks out of date: open it again while online. Sometimes it takes two opens.',
              ],
            }],
          },
        ],
      },
      {
        title: 'For family',
        sections: [
          {
            id: 'install', icon: '📲', title: 'Put it on a phone',
            parts: [
              {
                h: 'iPhone, iPad',
                steps: [
                  'Open this address in Safari: amy-hsu.github.io/xiaonuan-app',
                  'Tap the Share button, a square with an arrow pointing up. On newer iPhones, tap "⋯" next to the address bar first.',
                  'Scroll down, tap "Add to Home Screen", then "Add".',
                ],
              },
              {
                h: 'Android phone or tablet',
                steps: [
                  'Open this address in Chrome: amy-hsu.github.io/xiaonuan-app',
                  'Tap "📲 Install on this phone" on Xiao Nuan\'s home screen, or tap "⋮" at the top right and choose "Install app" or "Add to Home screen".',
                ],
              },
              {
                h: 'Good to know',
                tips: [
                  'If you open the link inside LINE, first choose to open it in Safari or Chrome. LINE\'s own browser can\'t install it.',
                  'After installing, open it once while online. After that it works without internet.',
                  'Always open it from the orange smiley icon on the home screen.',
                  'On iPhone, deleting the icon also deletes the settings, reminders, meals, music and recordings saved in it.',
                ],
              },
            ],
          },
          {
            id: 'settings', icon: '⚙️', title: 'First-time setup', go: '#/settings',
            parts: [
              {
                steps: [
                  'At the bottom of the home screen, tap "⚙️ Settings (for family)".',
                  'Fill in "What Xiao Nuan calls them", for example Grandma, Mom or Dad.',
                  'Fill in "City", for example Taipei, or tap "📍 Use phone location", so the weather works.',
                  'Fill in the family phone number and home address, and check the emergency number: 119 Taiwan, 999 Hong Kong, 120 mainland China, 911 US and Canada.',
                  'Finally, tap "💾 Save settings" at the bottom.',
                ],
              },
              {
                tips: [
                  'The Chinese accent can be Taiwan Mandarin, Cantonese or mainland Mandarin.',
                  'The Claude API key is optional. Chat works without it.',
                ],
              },
            ],
          },
          {
            id: 'free', icon: '💰', title: 'Does it cost anything?',
            parts: [{
              tips: [
                'No. Xiao Nuan is free: no app store, no sign-up, no password.',
                'Chatting is free. With nothing filled in, Xiao Nuan still chats about meals, health and feelings, and in an emergency tells you right away to call for help.',
                'No Claude subscription is needed. Jokes, brain games, stories, meals, weather, music, reminders, family voices and emergency help are free too.',
                'To make Xiao Nuan smarter, so it understands any topic and can also read the news and make up new stories, family can add a Claude API key in Settings.',
                'A key needs prepaid credit and is pay-as-you-go. It is separate from Claude\'s monthly plans. It is fine to skip it.',
                'With a key, choosing "Claude Haiku 5.5" under "Model" in Settings costs the least.',
              ],
            }],
          },
          {
            id: 'privacy', icon: '🔒', title: 'Privacy',
            parts: [{
              tips: [
                'Settings, chat history, meals, reminders, music and recordings stay on this phone only.',
                'Checking the weather sends the city name to a free weather service.',
                'With a key, the chat goes to Claude to get an answer.',
              ],
            }],
          },
        ],
      },
    ],
  },
};
