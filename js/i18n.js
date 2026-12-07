/*
 * 화면 언어 (English 기본 / 한국어).
 *
 * - 언어는 localStorage 에 남고, 처음 방문하면 English 다.
 * - t('한국어 문장') 은 화면 언어에 맞는 문장을 돌려준다. 사전에 없으면 한국어 그대로.
 * - 메뉴 이름은 js/foods.en.js 의 M.foodEn 을 쓴다.
 * - index.html 의 data-i18n / data-i18n-ph / data-i18n-aria 는 applyStatic 이 채운다.
 */
(function (M) {
  'use strict';

  const KEY = 'today-menu:lang';
  const listeners = [];

  function readSaved() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw === 'ko' || raw === 'en' ? raw : null;
    } catch (error) {
      return null;
    }
  }

  let lang = readSaved() || 'en';

  const DICT = {
    // ---- 사이트 공통
    '오늘 메뉴는?': "What's for lunch?",
    '본문으로 건너뛰기': 'Skip to content',
    'GitHub에서 소스 보기': 'View source on GitHub',
    '이 페이지는 자바스크립트가 켜져 있어야 동작합니다.': 'This page needs JavaScript to work.',
    '닫기': 'Close',
    '점심': 'Lunch',
    '저녁': 'Dinner',

    // ---- 처음 화면
    '랜덤으로 뽑기!': 'Pick one for me!',
    '최근에 본 메뉴': 'Recently viewed',
    '어떤 종류가 당기나요?': 'What are you in the mood for?',
    '고른 종류 안에서만 뽑아요. 여러 개를 골라도 돼요.': 'We only draw from what you pick. Choose as many as you like.',
    '먹고 싶은 게 있으면 직접 골라요': 'Or pick a dish yourself',
    '메뉴 이름으로 찾기 (예: 김치찌개, ㄱㅊㅉㄱ)': 'Search dishes (e.g. kimchi stew)',
    '메뉴 이름으로 찾기': 'Search dishes',
    '위치는 주변 가게를 찾을 때만 쓰고, 이 사이트는 어디에도 저장하지 않아요.': 'Location is used only to find nearby restaurants, and nothing is stored.',
    '전체': 'All',
    '배꼽시계 울렸죠? 제가 골라 드릴게요!': 'Hungry already? Let me choose for you!',
    '고민은 그만! 버튼 한 번이면 끝나요.': 'Stop thinking. One tap and it is done.',
    '오늘은 뭐가 당기세요?': 'What sounds good today?',
    '먹고 싶은 게 있으면 아래에서 콕 눌러요.': 'Craving something? Tap it below.',
    '종류를 고르면 그 안에서만 뽑아 드려요.': 'Pick a category and I only draw from there.',

    // ---- 결과 무대
    '다시 뽑기': 'Draw again',
    '공유하기': 'Share',
    '처음으로': 'Start over',
    '처음으로 돌아가기': 'Back to the start',
    '우리 집에서 만들 레시피 알아보기': 'Cook it at home',
    '두구두구…': 'Drum roll…',
    '링크를 복사했어요. 붙여 넣어 보내 보세요!': 'Link copied. Paste it anywhere!',
    '복사하지 못했어요. 주소창의 주소를 복사해 주세요.': 'Could not copy. Please copy the URL from the address bar.',

    // ---- 동적 문장 (자리표시자 사용)
    '_title_home': "What's for lunch? · Pick lunch or dinner at random",
    '_title_result': "Today's {meal}: {dish}!! · What's for lunch?",
    '_verdict_pre': "Today's {meal} is",
    '_verdict_aria': "Today's {meal} is {dish}!!",
    '_count_cats': 'Drawing from {n} dishes ({label})',
    '_count_all': 'Pick one of {n} dishes',
    '_other_cats': ' +{n} more',
    '_n_dishes': '{n} dishes',
    '_empty': 'No dish matches “{q}”. Try another word?',
    '_share_text': "Today's {meal} is {dish}!!",

    // ---- 레시피
    '재료': 'Ingredients',
    '챙긴 재료는 눌러서 표시해요': 'Tap what you already have',
    '양념': 'Sauce',
    '만드는 순서': 'Method',
    '끝낸 단계는 눌러서 표시해요': 'Tap a step when it is done',
    '냠이의 한마디': "Nyam's tip",
    '다른 레시피도 궁금하다면': 'Want more recipes?',
    '재료 목록 복사': 'Copy shopping list',
    '완성! 맛있게 드세요': 'All done! Enjoy your meal',
    '냠이가 레시피 수첩을 펼치는 중': 'Nyam is opening the recipe book',
    '레시피 수첩을 펼치지 못했어요': 'Could not open the recipe book',
    '인터넷 연결을 확인하고 다시 눌러 주세요. 아래에서 다른 레시피를 바로 찾아볼 수도 있어요.': 'Check your connection and try again. You can also look for other recipes below.',
    '다시 시도하기': 'Try again',
    '재료 목록을 복사했어요. 장 볼 때 붙여 넣으세요!': 'Shopping list copied. Paste it when you shop!',
    '복사하지 못했어요.': 'Could not copy.',
    '여러 요리법을 미리 살펴보고 집에서 따라 하기 쉽게 정리한 기본 레시피예요. 불 세기와 간은 입맛과 조리 도구에 맞게 조절하세요.': 'A baseline home recipe written for this project after comparing common methods. Adjust heat and seasoning to taste.',
    '_steps': '{n} / {m} steps',
    '_serves': 'Serves {n}',
    '_time': 'Time ',
    '_sr_step': 'Step {n}. ',
    '_difficulty': 'Level ',
    '_copy_list_title': '{dish} ingredients ({n} servings)',
    '_recipe_lang_note': 'Recipe text is provided in Korean for now.',
    '만개의레시피': '10000recipe',
    '쉬움': 'Easy',
    '보통': 'Normal',
    '도전': 'Challenging',
    '유튜브 영상': 'YouTube videos',
    '네이버 검색': 'Naver search',

    // ---- 주변 맛집
    '준비하는 중': 'Getting ready',
    '정확한 위치를 확인해도 될까요?': 'Can we check your location?',
    '_loc_intro': 'Only used to find {dish} near you. This site stores nothing.',
    '좋아요, 내 주변에서 찾기': 'Yes, find places near me',
    '동네 이름으로 찾을래요': 'Search by area name instead',
    '버튼을 누르면 브라우저가 한 번 더 물어봐요. “허용”을 눌러 주세요.': 'Your browser will ask once more. Please tap Allow.',
    '위치를 확인하는 중': 'Checking your location',
    '_looking_nearby': 'Looking for {dish} near you',
    '위치 권한이 꺼져 있어요': 'Location permission is off',
    '주소창 왼쪽의 자물쇠(또는 설정) 아이콘을 눌러 “위치”를 허용으로 바꾼 뒤 다시 시도해 주세요. 동네 이름으로도 찾을 수 있어요.': 'Open the lock icon in the address bar, allow Location, then try again. You can also search by area name.',
    '위치를 찾는 데 너무 오래 걸려요': 'Finding your location is taking too long',
    '실내나 지하에서는 위치가 잘 안 잡힐 수 있어요. 다시 시도하거나 동네 이름으로 찾아 주세요.': 'Indoors or underground the signal can be weak. Try again or search by area name.',
    '지금은 위치를 알 수 없어요': 'Location is unavailable right now',
    '기기의 위치 기능이 꺼져 있는지 확인해 주세요. 동네 이름으로도 찾을 수 있어요.': 'Check that location services are on. You can also search by area name.',
    '이 브라우저는 위치 기능이 없어요': 'This browser has no location support',
    '동네 이름으로 찾아 드릴게요.': 'We will search by area name instead.',
    '이 주소에서는 위치를 쓸 수 없어요': 'Location needs a secure address',
    '브라우저는 https 주소에서만 위치를 알려 줘요. 동네 이름으로 찾아 드릴게요.': 'Browsers share location only on https. We will search by area name instead.',
    '동네 이름으로 찾기': 'Search by area',
    '예: 강남역, 해운대, 전주 객사': 'e.g. Gangnam Station, Haeundae',
    '동네나 역 이름': 'Area or station name',
    '_searching_area': 'Searching near {area}',
    '_area_not_found': 'Could not find {area}. Try a station or district name.',
    '어느 동네에서 찾을까요?': 'Which area?',
    '동네, 역, 건물 이름을 적어 주세요.': 'Enter an area, station or building name.',
    '찾기': 'Search',
    '내 위치로 찾기': 'Use my location',
    '지금은 이 화면 안에 가게 목록을 불러올 수 없어서 지도로 안내해요.': 'The list cannot load here, so we will open a map for you.',
    '위치를 확인했어요!': 'Location found!',
    '_near_area': 'Searching near {area}',
    '_map_intro': 'Open a map to see {dish} near you. Pick one:',
    '_accuracy': 'Location is accurate to about {x}. On a desktop it may be off.',
    '카카오맵에서 보기': 'Open in Kakao Map',
    '네이버 지도에서 보기': 'Open in Naver Map',
    '구글 지도에서 보기': 'Open in Google Maps',
    '다른 동네에서 찾기': 'Search another area',
    '더 보기': 'Load more',
    '찾을 거리': 'Distance',
    '정렬': 'Sort',
    '가까운 순': 'Nearest first',
    '관련도 순': 'Most relevant',
    '다른 지도에서도 보기': 'Open in other maps',
    '카카오맵': 'Kakao Map',
    '네이버 지도': 'Naver Map',
    '구글 지도': 'Google Maps',
    '내 위치': 'My location',
    ' 근처': ' nearby',
    '데모 자료': 'Demo data',
    '찾는 중…': 'Searching…',
    '가게 목록을 불러오지 못했어요. 아래 ‘다른 지도에서도 보기’로 바로 찾아볼 수 있어요. ': 'Could not load the list. Use the map links below instead. ',
    '다시 시도': 'Retry',
    '더 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.': 'Could not load more. Please try again shortly.',
    '_accuracy_short': ' · accuracy ~{x}',
    '_pin_label': 'Number {n} {name}',
    '카카오 지도 응답이 없습니다': 'Kakao Map is not responding',
    '카카오 장소 검색 오류': 'Kakao place search failed',
    '_places_pre': 'Find ',
    '_places_post': ' near me',
    '_sheet_places': '{dish} near you',
    '_sheet_recipe': 'How to cook {dish}',
    '_near_empty': 'No {dish} places within {range}',
    '_widen': 'Search up to {range}',
    '다른 메뉴 뽑기': 'Draw another dish',
    '_count_total_more': 'Showing {shown} of {total} places',
    '_count_total': '{n} places found',
    '_widened_prefix': 'Few places close by, so we widened to {range}. ',
    '_range_prefix': 'Within {range}: ',
    '가게 정보·후기': 'Details & reviews',
    '길찾기': 'Directions',
    '전화': 'Call',
  };

  // 기호 키의 한국어 (일반 문장은 키 자체가 한국어라 필요 없다)
  const KO = {
    '_title_home': '오늘 메뉴는? · 점심·저녁 메뉴 랜덤 뽑기',
    '_title_result': '오늘 {meal} 메뉴는 {dish}!! · 오늘 메뉴는?',
    '_verdict_pre': '오늘 {meal} 메뉴는',
    '_verdict_aria': '오늘 {meal} 메뉴는 {dish}!!',
    '_count_cats': '{label} {n}가지 중에서 뽑아요',
    '_count_all': '{n}가지 메뉴 중 하나를 골라 드려요',
    '_other_cats': ' 외 {n}종류',
    '_n_dishes': '{n}가지',
    '_empty': '‘{q}’ 메뉴는 아직 없어요. 다른 이름으로 찾아볼까요?',
    '_share_text': '오늘 {meal} 메뉴는 {dish}!!',
    '_steps': '{n} / {m} 단계',
    '_serves': '{n}인분',
    '_time': '걸리는 시간 ',
    '_sr_step': '{n}단계. ',
    '_difficulty': '난이도 ',
    '_copy_list_title': '{dish} 재료 ({n}인분)',
    '_recipe_lang_note': '',
    '_loc_intro': '지금 계신 곳 주변의 {dish} 맛집을 찾는 데만 써요. 이 사이트는 위치를 어디에도 저장하지 않아요.',
    '_looking_nearby': '주변 {dish} 맛집을 살피는 중',
    '_searching_area': '‘{area}’ 근처를 찾는 중',
    '_area_not_found': '‘{area}’을(를) 찾지 못했어요. 역이나 동 이름으로 다시 적어 주세요.',
    '_near_area': '‘{area}’ 근처로 찾아볼게요',
    '_map_intro': '지도에서 주변 {dish} 맛집을 바로 보여 드릴게요. 보고 싶은 지도를 골라 주세요.',
    '_accuracy': '위치 오차가 약 {x}예요. PC에서는 정확하지 않을 수 있어요.',
    '_accuracy_short': ' · 위치 오차 약 {x}',
    '_pin_label': '{n}번 {name}',
    '_places_pre': '주변 ',
    '_places_post': ' 맛집 알아보기',
    '_sheet_places': '주변 {dish} 맛집',
    '_sheet_recipe': '{dish} 레시피',
    '_near_empty': '{range} 안에는 {dish} 가게가 안 보여요',
    '_widen': '{range}까지 넓혀 찾기',
    '다른 메뉴 뽑기': '다른 메뉴 뽑기',
    '_count_total_more': '{total}곳 중 {shown}곳을 보고 있어요',
    '_count_total': '{n}곳을 찾았어요',
    '_widened_prefix': '가까이에 적어서 {range}까지 넓혀 찾았어요. ',
    '_range_prefix': '{range} 안에서 ',
    '가게 정보·후기': '가게 정보·후기',
    '길찾기': '길찾기',
    '전화': '전화',
  };

  function t(text, vars) {
    let out;
    if (lang === 'ko') out = KO[text] != null ? KO[text] : text;
    else out = DICT[text] != null ? DICT[text] : KO[text] != null ? KO[text] : text;
    if (vars) for (const [key, value] of Object.entries(vars)) out = out.split('{' + key + '}').join(String(value));
    return out;
  }

  function foodName(food) {
    if (!food) return '';
    if (lang === 'ko') return food.name;
    return (M.foodEn && M.foodEn[food.id]) || food.name;
  }

  function foodLine(food) {
    if (!food) return '';
    if (lang === 'ko') return food.line || '';
    return (M.lineEn && M.lineEn[food.id]) || food.line || '';
  }

  function catName(cat) {
    if (!cat) return '';
    if (lang === 'ko') return cat.name;
    return (M.catEn && M.catEn[cat.id]) || cat.name;
  }

  /** 결과 문장의 조사. 영어에는 조사가 없다. */
  function ida(word) {
    if (lang !== 'ko') return word;
    return M.ida(word);
  }

  function applyStatic(root) {
    const doc = root || document;
    for (const el of doc.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
    for (const el of doc.querySelectorAll('[data-i18n-ph]')) el.setAttribute('placeholder', t(el.dataset.i18nPh));
    for (const el of doc.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
    for (const toggle of document.querySelectorAll('[data-lang-toggle]')) {
      const next = lang === 'ko' ? 'English' : '한국어';
      toggle.textContent = next;
      toggle.setAttribute('aria-label', lang === 'ko' ? 'Switch to English' : '한국어로 보기');
      toggle.setAttribute('lang', lang === 'ko' ? 'en' : 'ko');
      toggle.title = lang === 'ko' ? 'Switch to English' : '한국어로 보기';
    }
    document.documentElement.lang = lang;
    document.title = t('오늘 메뉴는?');
  }

  function setLang(next) {
    if (next !== 'ko' && next !== 'en') return;
    if (next === lang) return;
    lang = next;
    try {
      localStorage.setItem(KEY, lang);
    } catch (error) {
      /* 사생활 보호 모드: 저장 없이 계속 */
    }
    applyStatic();
    for (const fn of listeners) fn(lang);
  }

  M.i18n = {
    get lang() {
      return lang;
    },
    isKo() {
      return lang === 'ko';
    },
    t,
    foodName,
    foodLine,
    catName,
    ida,
    applyStatic,
    setLang,
    toggle() {
      setLang(lang === 'ko' ? 'en' : 'ko');
    },
    on(fn) {
      listeners.push(fn);
    },
  };

  // 다른 파일에서 짧게 쓰도록
  M.t = t;
  M.foodName = foodName;
  M.foodLine = foodLine;
  M.catName = catName;
  M.ida = ida;
})((window.MENU = window.MENU || {}));
