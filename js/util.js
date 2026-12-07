/* 여러 곳에서 쓰는 작은 도구들. */
(function (M) {
  'use strict';

  const params = new URLSearchParams(location.search);

  function parseGeo(text) {
    const m = /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(text || '');
    return m ? { lat: Number(m[1]), lng: Number(m[2]) } : null;
  }

  // 주소 뒤에 붙이는 개발·시험용 옵션.
  //   ?fast          연출 시간을 거의 0으로
  //   ?demo          카카오 키 없이 가짜 가게 자료로 맛집 화면 보기 (화면에 "데모"라고 표시됨)
  //   ?geo=37.5,127  실제 위치 대신 이 좌표 쓰기
  M.flags = {
    fast: params.has('fast'),
    demo: params.has('demo'),
    geo: parseGeo(params.get('geo')),
  };

  M.config = Object.assign({ kakaoJsKey: '', repoUrl: '' }, window.MENU_CONFIG || {});

  M.reducedMotion = function () {
    return M.flags.fast || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  };

  M.$ = function (selector, root) {
    return (root || document).querySelector(selector);
  };
  M.$$ = function (selector, root) {
    return Array.from((root || document).querySelectorAll(selector));
  };

  /**
   * 요소를 만든다. 글자는 모두 텍스트 노드로 들어가므로 바깥에서 온 글(가게 이름 등)을 넣어도 안전하다.
   * `html` 은 이 저장소 안에서 만든 고정 마크업(SVG)에만 쓴다.
   */
  M.h = function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) {
      for (const [key, value] of Object.entries(props)) {
        if (value == null || value === false) continue;
        if (key === 'class') el.className = value;
        else if (key === 'text') el.textContent = value;
        else if (key === 'html') el.innerHTML = value;
        else if (key === 'vars') for (const [k, v] of Object.entries(value)) el.style.setProperty(k, v);
        else if (key === 'dataset') Object.assign(el.dataset, value);
        else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value);
        else if (value === true) el.setAttribute(key, '');
        else el.setAttribute(key, value);
      }
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return el;
  };

  M.wait = function (ms) {
    return new Promise((resolve) => setTimeout(resolve, M.flags.fast ? Math.min(ms, 10) : ms));
  };

  // 기기에 남기는 작은 기록 (끼니 선택, 고른 종류, 최근 메뉴). 저장이 막힌 브라우저에서도 동작해야 한다.
  M.store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem('today-menu:' + key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (error) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem('today-menu:' + key, JSON.stringify(value));
      } catch (error) {
        /* 사생활 보호 모드 등: 저장 없이 계속 */
      }
    },
  };

  // ---- 한글 다루기

  const HANGUL_START = 0xac00;
  const HANGUL_END = 0xd7a3;
  const CHOSEONG = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';

  /** 마지막 글자에 받침이 있는가. */
  M.hasBatchim = function (word) {
    const ch = String(word).trim().slice(-1);
    const code = ch.charCodeAt(0);
    if (code >= HANGUL_START && code <= HANGUL_END) return (code - HANGUL_START) % 28 !== 0;
    return /[136780lmnLMN]/.test(ch);
  };

  /** "치킨" → "치킨이다", "김치찌개" → "김치찌개다" */
  M.ida = function (word) {
    return word + (M.hasBatchim(word) ? '이다' : '다');
  };

  /** "김치찌개" → "ㄱㅊㅉㄱ" */
  M.choseong = function (text) {
    let out = '';
    for (const ch of String(text)) {
      const code = ch.charCodeAt(0);
      if (code >= HANGUL_START && code <= HANGUL_END) out += CHOSEONG[Math.floor((code - HANGUL_START) / 588)];
      else if (ch !== ' ') out += ch;
    }
    return out;
  };

  M.squash = function (text) {
    return String(text || '').toLowerCase().replace(/\s+/g, '');
  };

  /** 검색어가 음식과 맞는가. 이름·검색 키워드·초성으로 본다. */
  M.matchFood = function (food, query) {
    const q = M.squash(query);
    if (!q) return true;
    if (M.squash(food.name).includes(q)) return true;
    if (food.kw && M.squash(food.kw).includes(q)) return true;
    if (/^[ㄱ-ㅎ]+$/.test(q)) return M.choseong(food.name).includes(q);
    return false;
  };

  // ---- 메뉴 찾기

  M.foodById = Object.create(null);
  M.catById = Object.create(null);
  for (const cat of M.categories) M.catById[cat.id] = cat;
  for (const food of M.foods) M.foodById[food.id] = food;

  // ---- 화면 아래 알림

  let toastTimer = 0;
  M.toast = function (message) {
    const el = M.$('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-on'), 2400);
  };

  M.copyText = async function (text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      const area = M.h('textarea', { class: 'sr', 'aria-hidden': 'true' });
      area.value = text;
      document.body.append(area);
      area.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }
      area.remove();
      return ok;
    }
  };

  // ---- 거리와 좌표

  M.formatDistance = function (meters) {
    const m = Number(meters);
    if (!Number.isFinite(m)) return '';
    if (m < 1000) return Math.max(10, Math.round(m / 10) * 10) + 'm';
    return (m / 1000).toFixed(m < 10000 ? 1 : 0) + 'km';
  };

  /** 걸어서 몇 분인지. 멀면(1.5km 초과) 빈 글자. 분당 75m로 어림한다. */
  M.walkTime = function (meters) {
    const m = Number(meters);
    if (!Number.isFinite(m) || m > 1500) return '';
    const minutes = Math.max(1, Math.round(m / 75));
    if (M.i18n && !M.i18n.isKo()) return 'Walk ' + minutes + ' min';
    return '걸어서 ' + minutes + '분';
  };

  /**
   * 위도·경도(WGS84) → 카카오맵 주소에 쓰는 좌표(WCONGNAMUL).
   * 중부원점 TM(GRS80, 원점 38°N 127°E, 가산 200000/500000)을 2.5배 한 값이다.
   */
  M.wcong = function (lat, lng) {
    const a = 6378137;
    const f = 1 / 298.257222101;
    const lat0 = (38 * Math.PI) / 180;
    const lng0 = (127 * Math.PI) / 180;
    const e2 = 2 * f - f * f;
    const ep2 = e2 / (1 - e2);
    const arc = (p) =>
      a *
      ((1 - e2 / 4 - (3 * e2 * e2) / 64 - (5 * e2 ** 3) / 256) * p -
        ((3 * e2) / 8 + (3 * e2 * e2) / 32 + (45 * e2 ** 3) / 1024) * Math.sin(2 * p) +
        ((15 * e2 * e2) / 256 + (45 * e2 ** 3) / 1024) * Math.sin(4 * p) -
        ((35 * e2 ** 3) / 3072) * Math.sin(6 * p));
    const p = (lat * Math.PI) / 180;
    const l = (lng * Math.PI) / 180;
    const N = a / Math.sqrt(1 - e2 * Math.sin(p) ** 2);
    const T = Math.tan(p) ** 2;
    const C = ep2 * Math.cos(p) ** 2;
    const A = (l - lng0) * Math.cos(p);
    const x = N * (A + ((1 - T + C) * A ** 3) / 6 + ((5 - 18 * T + T * T + 72 * C - 58 * ep2) * A ** 5) / 120) + 200000;
    const y =
      arc(p) -
      arc(lat0) +
      N * Math.tan(p) * ((A * A) / 2 + ((5 - T + 9 * C + 4 * C * C) * A ** 4) / 24 + ((61 - 58 * T + T * T + 600 * C - 330 * ep2) * A ** 6) / 720) +
      500000;
    return { x: Math.round(x * 2.5), y: Math.round(y * 2.5) };
  };

  /** 지도 사이트에서 "<검색어>"를 여는 주소들. 좌표가 있으면 그 주변으로 연다. */
  M.mapLinks = function (query, pos) {
    const q = encodeURIComponent(query);
    if (!pos) {
      return {
        kakao: 'https://map.kakao.com/link/search/' + q,
        naver: 'https://map.naver.com/p/search/' + q,
        google: 'https://www.google.com/maps/search/' + q,
      };
    }
    const w = M.wcong(pos.lat, pos.lng);
    const lat = pos.lat.toFixed(5);
    const lng = pos.lng.toFixed(5);
    return {
      kakao: 'https://map.kakao.com/?q=' + q + '&urlX=' + w.x + '&urlY=' + w.y + '&urlLevel=4',
      naver: 'https://map.naver.com/p/search/' + q + '?c=' + lng + ',' + lat + ',15,0,0,0,dh',
      google: 'https://www.google.com/maps/search/' + q + '/@' + lat + ',' + lng + ',15z',
    };
  };

  /** 스크립트 파일을 한 번만 불러온다. */
  const scriptLoads = Object.create(null);
  M.loadScript = function (src) {
    if (!scriptLoads[src]) {
      scriptLoads[src] = new Promise((resolve, reject) => {
        const el = M.h('script', { src });
        el.onload = () => resolve();
        el.onerror = () => {
          delete scriptLoads[src];
          el.remove();
          reject(new Error('불러오지 못했습니다: ' + src));
        };
        document.head.append(el);
      });
    }
    return scriptLoads[src];
  };
})((window.MENU = window.MENU || {}));
