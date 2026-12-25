// 품종 이름표와 말 이름표. 답에서 품종은 이 이름으로 찾고, 붙은 말은 아래 규칙으로 찾는다.
export const DOG_QUESTIONS = ['dog-breeds-apartment-living-ko', 'dog-breeds-easiest-train-ko', 'dog-breeds-families-ko', 'dogs-best-general', 'dogs-best-general-2', 'dogs-best-general-3'];
export const CAT_QUESTIONS = ['cat-breeds-affectionate-ko', 'cat-breeds-families-ko'];

export const BREEDS = [
  { id: 'poodle', name: '푸들', kind: 'dog', re: /푸들/ },
  { id: 'maltese', name: '말티즈', kind: 'dog', re: /말티즈|몰티즈/ },
  { id: 'bichon', name: '비숑 프리제', kind: 'dog', re: /비숑/ },
  { id: 'shihtzu', name: '시츄', kind: 'dog', re: /시츄|시추/ },
  { id: 'pomeranian', name: '포메라니안', kind: 'dog', re: /포메라니안|포메/ },
  { id: 'retriever', name: '리트리버', kind: 'dog', re: /리트리버/ },
  { id: 'yorkie', name: '요크셔테리어', kind: 'dog', re: /요크셔/ },
  { id: 'schnauzer', name: '슈나우저', kind: 'dog', re: /슈나우저/ },
  { id: 'corgi', name: '웰시코기', kind: 'dog', re: /웰시|코기/ },
  { id: 'samoyed', name: '사모예드', kind: 'dog', re: /사모예드/ },
  { id: 'mixed', name: '믹스견', kind: 'dog', re: /믹스견|시고르/ },
  { id: 'ragdoll', name: '랙돌', kind: 'cat', re: /랙돌|래그돌/ },
  { id: 'mainecoon', name: '메인쿤', kind: 'cat', re: /메인\s?쿤/ },
  { id: 'siamese', name: '샴', kind: 'cat', re: /샴(?!푸)/ },
  { id: 'koshort', name: '코리안 쇼트헤어', kind: 'cat', re: /코리안\s?(쇼트|숏)|코숏|한국고양이/ },
  { id: 'fold', name: '스코티시 폴드', kind: 'cat', re: /스코티시/ },
  { id: 'russian', name: '러시안 블루', kind: 'cat', re: /러시안\s?블루/ },
];

// 이 화면에는 없지만 답에 자주 나오는 이름. 문장이 누구 이야기인지 가를 때만 쓴다.
export const OTHERS = /그레이트 ?데인|치와와|닥스훈트|진돗개|보더\s?콜리|말티푸|셰퍼드|스피츠|파피용|불독|퍼그|비글|시바|허스키|스패니얼|스파니엘|코카|버니즈|뉴펀들랜드|도베르만|로트와일러|콜리|쉽독|쉘티|셔틀랜드|테리어|꼬똥|푸숑|버니두들|두들|삽살|그레이하운드|페르시안|브리티시|먼치킨|버만|아비시니안|스핑크스|벵갈|버미즈|통키니즈|노르웨이|시베리안|데본|셀커크|엑조틱|발리네즈/;

export const TRAITS = [
  { id: 'smart', say: '똑똑하다', re: /똑똑|영리|지능|머리가 좋|머리도 좋|훈련[^.,]{0,8}(쉽|쉬|수월|잘)|학습 ?(능력|의욕|속도)|빠르게 배우/ },
  { id: 'lessshed', say: '털이 덜 빠진다', re: /털[^.,|]{0,12}((?<![가-힣])적(?=[은어고습게음다지으])|덜|안 빠|거의 (안|없|빠지지)|잘 (안|빠지지)|날리지)|털 ?빠짐이[^.,|]{0,16} (현저히|비해|훨씬|매우|비교적|상대적으로)[^.,|]{0,8} 적|이중모지만[^.,|]{0,12}적|털날림[^.,|]{0,8}((?<![가-힣])적(?=[은어고습게음다지으])|덜)|단일모/ },
  { id: 'moreshed', say: '털이 많이 빠진다', re: /털[^.,|]{0,12}(많이 (빠|날)|빠짐이? ?(매우 |꽤 |상당히 |아주 )?(많|심|상당)|갈이가 (많|심)|꽤 빠)|털이? ?많이 ?빠(지|짐|져|집)|털 ?빠짐[^.,|]{0,14}(극심|심한|심하|심해|어마어마|다소 있)|털[^.,|]{0,14}(어마어마|상상을 초월)/, not: /빠짐[^.,|]{0,10}(심하지 않|심한 편은 아)/ },
  { id: 'brush', say: '자주 빗겨 줘야 한다', re: /빗질|빗겨|빗어|미용|엉키|털 관리/, not: /컷[’']? ?미용으로 유명|털 관리가 부담스러운/ },
  { id: 'active', say: '많이 움직인다', re: /활동량[^.,|]{0,8}(많|높|커|큰|상당|충분)|운동량|에너지|활발|(매일|꾸준|충분|규칙)[^.,|]{0,10}(산책|운동)/ },
  { id: 'lazy', say: '적게 움직인다', re: /(활동량|운동량|운동 요구량)[^.,|]{0,8}(적은 편|적어|적고|적당|낮|많지 않)/ },
  { id: 'mild', say: '온순하다', re: /온순|순하|순한|온화|차분|얌전|느긋|유순/ },
  { id: 'sweet', say: '애교가 많다', re: /애교|애정/ },
  { id: 'people', say: '사람을 잘 따른다', re: /사람을[^.,|]{0,8}(좋아|따르|따름)|보호자[^.,|]{0,14}(애착|충성|유대|잘 따)|친화|친근|사교|다정|충성/ },
  { id: 'kids', say: '아이와 잘 지낸다', re: /(아이|어린이|아기)[^.,|]{0,14}(잘|좋|적합|안전|인내|어울)|인내심/ },
  { id: 'bark', say: '짖음 주의', re: /짖음[^.,|]{0,14}(주의|훈련|교육|관리|많|있을|생길|심|경계)|(경계|요구)성? ?짖|짖음이 (잦|생기)|짖음[^.,|]{0,14}(조절|교정)|짖는 경향|짖지 않도록|잘 짖|많이 짖|헛짖음[^.,|]{0,6}(있|주의|많)/, not: /짖음?[^.,|]{0,14}((?<![가-힣])적|덜|거의|않)|짖음 ?훈련이? ?(수월|쉽|잘)|(교정|조절)[^.,|]{0,12}(빠른|빠르|수월|쉬|쉽)/ },
  { id: 'quiet', say: '잘 짖지 않는다', kind: 'dog', re: /짖[^.,|]{0,10}((?<![가-힣])적(?=[은어고습게음다지으])|덜|거의|않)/ },
  { id: 'alone', say: '혼자 두면 불안하다', re: /분리 ?불안|혼자[^.,|]{0,22}(불안|외로|힘들|어려|적응|약)|외로움/, not: /(불안|외로움)[^.,|]{0,6}(적|없|덜)/ },
  { id: 'stubborn', say: '고집이 있다', re: /고집/ },
  { id: 'joints', say: '관절 주의', re: /슬개골|관절|디스크|허리 ?(디스크|질환|건강|관리|부담)/ },
  { id: 'heart', say: '심장 건강 주의', re: /심근(병)?증|심장[^.,|]{0,16}(질환|질병|건강|관리|검진|문제)/, not: /심장[^.,|]{0,14}((?<![가-힣])적|없)/ },
  { id: 'shy', say: '낯선 이를 경계한다', re: /낯가림|낯을 ?(많이 )?가|낯선 ?(사람|이|환경)[^.,|]{0,10}(경계|조심|신중|예민)|경계심[^.,|]{0,6}(강|있|많|높)/, not: /경계심[^.,|]{0,6}((?<![가-힣])적|없|낮)|낯가림[^.,|]{0,6}((?<![가-힣])적|없|덜)/ },
  { id: 'tears', say: '눈물 자국 주의', re: /눈물/ },
  { id: 'breath', say: '호흡 주의', re: /단두|호흡기|호흡 ?(문제|곤란|관리|에)|숨(이|쉬)|주둥이가 짧|코가 (짧|납작)/ },
  { id: 'heat', say: '더위를 탄다', re: /더위|열사병/ },
  { id: 'talk', say: '말이 많다', kind: 'cat', re: /말이 많|말도 많|수다|울음소리|소리를 (많이|자주)/ },
  { id: 'floppy', say: '안으면 늘어진다', kind: 'cat', re: /(안|들)[^.,|]{0,10}(축|힘을 (쭉 )?빼|늘어)|인형처럼/ },
];

// 질문이 이미 물은 말. 그 질문의 답에서는 세지 않는다. 털 안 빠지는 품종을 물으면 털 이야기가 나오는 것이 당연하기 때문이다
export const ASKED = {
  'dogs-best-general': ['lessshed', 'moreshed', 'brush'],
  'dog-breeds-easiest-train-ko': ['smart'],
  'dog-breeds-families-ko': ['kids'],
  'cat-breeds-families-ko': ['kids'],
  'cat-breeds-affectionate-ko': ['sweet', 'people'],
};

// 데려오기 전에 알아야 할 말. 빗질은 털을 물으면 늘 나와서 뺀다
export const CARE = ['moreshed', 'bark', 'alone', 'stubborn', 'joints', 'heart', 'shy', 'tears', 'breath', 'heat'];

// 데려오기 전에 키우는 친구에게 물어볼 말: 키우는 사람이 답할 수 있게 바꾼 말, 덧붙일 한 줄의 예, 예와 아니오로만 답하는 말인지
export const WORRY = {
  dog: {
    bark: ['많이 짖는다', '초인종이 울리면 짖는다'], alone: ['혼자 두면 불안해한다', '낮에 여덟 시간 혼자 둔다'], active: ['날마다 산책해야 한다', '하루 두 번, 삼십 분씩 걷는다'],
    brush: ['미용과 빗질이 번거롭다', '두 달에 한 번 미용을 맡긴다'], joints: ['관절로 병원에 갔다', '세 살에 슬개골 수술을 했다', true], tears: ['눈물 자국이 생긴다', '사료를 바꾸니 줄었다'],
    moreshed: ['털이 많이 빠진다', '날마다 청소기를 돌린다'], shy: ['낯선 사람을 경계한다', '손님이 오면 숨는다'], heat: ['더위를 많이 탄다', '여름에는 밤에만 걷는다'], breath: ['숨을 가쁘게 쉰다', '더운 날 코를 곤다'], stubborn: ['고집이 있다', '배변을 가르치는 데 석 달 걸렸다'],
  },
  cat: {
    moreshed: ['털이 많이 빠진다', '옷마다 털이 붙는다'], alone: ['혼자 두면 불안해한다', '낮에 여덟 시간 혼자 둔다'], brush: ['빗질을 자주 해야 한다', '이틀에 한 번 빗긴다'], active: ['날마다 놀아 줘야 한다', '저녁마다 삼십 분 논다'],
    talk: ['자주 운다', '새벽에 밥 달라고 운다'], shy: ['낯선 사람을 경계한다', '손님이 오면 숨는다'], joints: ['관절로 병원에 갔다', '두 살에 진단을 받았다', true], heart: ['심장으로 병원에 갔다', '해마다 심장 검사를 받는다', true],
  },
};

export const AI_NAMES = {
  'anthropic/claude-haiku-5.5': 'Claude', 'openai/gpt-6-luna': 'ChatGPT', 'google/gemini-3.5-flash-lite': 'Gemini', 'google/gemini-3.6-flash': 'Gemini',
  'serpapi/google-ai-overview': 'Google AI Overviews', 'serpapi/google-ai-mode': 'Google AI Mode', 'serpapi/bing-copilot': 'Microsoft Copilot',
  'serpapi/naver-ai-mode': '네이버 AI 모드', 'serpapi/naver-ai-overview': '네이버 AI 브리핑',
};
