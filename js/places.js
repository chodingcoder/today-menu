/*
 * 주변 맛집 찾기.
 *
 * 흐름: 위치를 써도 되는지 묻기 → 위치 확인 → 주변 가게 찾기 → 목록과 지도.
 *
 * 가게 자료는 "제공자"가 가져온다.
 *   - 카카오 키가 있으면 카카오맵(JavaScript SDK)에서 가져와 이 사이트 안에 목록과 지도로 보여 준다.
 *   - 키가 없거나 카카오를 불러오지 못하면, 내 위치 기준으로 지도 사이트를 여는 버튼을 보여 준다.
 *   - 주소에 ?demo 를 붙이면 가짜 자료(js/demo-places.js)로 화면만 확인할 수 있다.
 *
 * 제공자가 갖춰야 할 것:
 *   ready()                              → Promise
 *   region({lat,lng})                    → Promise<string>   동네 이름, 모르면 ''
 *   geocode(text)                        → Promise<{lat,lng,label}|null>
 *   search({keyword,code,pos,radius,sort}) → Promise<{items,total,more}>   more 는 다음 쪽을 가져오는 함수 또는 null
 *   map(el, pos)                         → { show(items), focus(id), onPick(fn), resize(), destroy() }
 * 가게 하나: { id, name, category, distance, address, phone, url, lat, lng }
 */
(function (M) {
  'use strict';

  const { h } = M;
  const RADII = [500, 1000, 3000, 10000, 20000];
  const SDK_URL = 'https://dapi.kakao.com/v2/maps/sdk.js';
  const radiusText = (meters) => (meters < 1000 ? meters + 'm' : meters / 1000 + 'km');

  // ------------------------------------------------------------------ 카카오 제공자

  function kakaoProvider(key) {
    let loading = null;

    function ready() {
      if (!loading) {
        loading = new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('카카오 지도 응답이 없습니다')), 12000);
          M.loadScript(SDK_URL + '?appkey=' + encodeURIComponent(key) + '&libraries=services&autoload=false').then(
            () => {
              try {
                window.kakao.maps.load(() => {
                  clearTimeout(timer);
                  resolve();
                });
              } catch (error) {
                clearTimeout(timer);
                reject(error);
              }
            },
            (error) => {
              clearTimeout(timer);
              reject(error);
            },
          );
        });
        loading.catch(() => {
          loading = null;
        });
      }
      return loading;
    }

    const toItem = (d) => ({
      id: String(d.id),
      name: d.place_name,
      category: String(d.category_name || '').split('>').pop().trim(),
      distance: d.distance === '' || d.distance == null ? null : Number(d.distance),
      address: d.road_address_name || d.address_name || '',
      phone: d.phone || '',
      url: /^https?:\/\//.test(d.place_url || '') ? d.place_url.replace(/^http:/, 'https:') : '',
      lat: Number(d.y),
      lng: Number(d.x),
    });

    function search(query) {
      const maps = window.kakao.maps;
      // 카카오는 "다음 쪽"을 부르면 같은 콜백을 다시 부른다. 그때마다 기다리던 쪽에 결과를 넘긴다.
      let deliver = null;
      const next = () => new Promise((resolve, reject) => (deliver = { resolve, reject }));
      const first = next();
      const options = {
        location: new maps.LatLng(query.pos.lat, query.pos.lng),
        radius: query.radius,
        size: 15,
        sort: query.sort === 'accuracy' ? maps.services.SortBy.ACCURACY : maps.services.SortBy.DISTANCE,
      };
      if (query.code) options.category_group_code = query.code;
      new maps.services.Places().keywordSearch(
        query.keyword,
        (data, status, pagination) => {
          const waiting = deliver;
          deliver = null;
          if (!waiting) return;
          if (status === maps.services.Status.OK) {
            waiting.resolve({
              items: data.map(toItem),
              total: pagination.totalCount,
              more: pagination.hasNextPage
                ? () => {
                    const page = next();
                    pagination.nextPage();
                    return page;
                  }
                : null,
            });
          } else if (status === maps.services.Status.ZERO_RESULT) {
            waiting.resolve({ items: [], total: 0, more: null });
          } else {
            waiting.reject(new Error('카카오 장소 검색 오류'));
          }
        },
        options,
      );
      return first;
    }

    function region(pos) {
      const maps = window.kakao.maps;
      return new Promise((resolve) => {
        new maps.services.Geocoder().coord2RegionCode(pos.lng, pos.lat, (result, status) => {
          if (status !== maps.services.Status.OK || !result.length) return resolve('');
          const r = result.find((x) => x.region_type === 'H') || result[0];
          resolve([r.region_2depth_name, r.region_3depth_name].filter(Boolean).join(' ') || r.address_name || '');
        });
      });
    }

    function geocode(text) {
      const maps = window.kakao.maps;
      return new Promise((resolve) => {
        new maps.services.Places().keywordSearch(
          text,
          (data, status) => {
            if (status === maps.services.Status.OK && data.length) {
              return resolve({ lat: Number(data[0].y), lng: Number(data[0].x), label: data[0].place_name });
            }
            new maps.services.Geocoder().addressSearch(text, (found, s2) => {
              if (s2 === maps.services.Status.OK && found.length) {
                resolve({ lat: Number(found[0].y), lng: Number(found[0].x), label: found[0].address_name || text });
              } else resolve(null);
            });
          },
          { size: 1 },
        );
      });
    }

    function map(el, pos) {
      const maps = window.kakao.maps;
      const center = new maps.LatLng(pos.lat, pos.lng);
      const view = new maps.Map(el, { center, level: 4 });
      const pins = new Map();
      let pick = () => {};
      new maps.CustomOverlay({ map: view, position: center, content: h('div', { class: 'me-dot', title: '내 위치' }), zIndex: 1 });
      return {
        show(items) {
          for (const pin of pins.values()) pin.overlay.setMap(null);
          pins.clear();
          const bounds = new maps.LatLngBounds();
          bounds.extend(center);
          items.forEach((item, index) => {
            const position = new maps.LatLng(item.lat, item.lng);
            const el2 = pinElement(item, index, () => pick(item.id));
            const overlay = new maps.CustomOverlay({ map: view, position, content: el2, yAnchor: 1, clickable: true, zIndex: 2 });
            pins.set(item.id, { overlay, el: el2, position });
            bounds.extend(position);
          });
          view.setBounds(bounds, 48, 36, 28, 36);
        },
        focus(id) {
          for (const [key, pin] of pins) {
            pin.el.classList.toggle('is-on', key === id);
            pin.overlay.setZIndex(key === id ? 5 : 2);
          }
          const pin = pins.get(id);
          if (pin) view.panTo(pin.position);
        },
        onPick(fn) {
          pick = fn;
        },
        resize() {
          view.relayout();
        },
        destroy() {
          for (const pin of pins.values()) pin.overlay.setMap(null);
          pins.clear();
          el.replaceChildren();
        },
      };
    }

    return { name: 'kakao', ready, search, region, geocode, map };
  }

  function pinElement(item, index, onClick) {
    return h('button', { type: 'button', class: 'pin', 'aria-label': index + 1 + '번 ' + item.name, onclick: onClick }, String(index + 1));
  }
  M.pinElement = pinElement;

  // 제공자는 한 번만 준비한다. 실패하면 이유를 남기고 지도 열기 방식으로 넘어간다.
  let providerPromise = null;
  let providerProblem = '';

  function getProvider() {
    if (!providerPromise) {
      providerPromise = (async () => {
        try {
          let provider = null;
          if (M.flags.demo) {
            await M.loadScript('js/demo-places.js');
            provider = M.demoPlaces;
          } else if (M.config.kakaoJsKey) {
            provider = kakaoProvider(M.config.kakaoJsKey);
          } else {
            providerProblem = 'nokey';
            return null;
          }
          await provider.ready();
          providerProblem = '';
          return provider;
        } catch (error) {
          providerProblem = 'sdk';
          console.warn('[오늘 메뉴는?] 카카오 지도를 불러오지 못했습니다. 키와 등록한 사이트 주소(JavaScript SDK 도메인)를 확인하세요.', error);
          providerPromise = null; // 다음에 다시 시도할 수 있게
          return null;
        }
      })();
    }
    return providerPromise;
  }

  // ------------------------------------------------------------------ 위치

  function getPosition() {
    if (M.flags.geo) return M.wait(900).then(() => ({ lat: M.flags.geo.lat, lng: M.flags.geo.lng, accuracy: 30 }));
    return new Promise((resolve, reject) => {
      if (!('geolocation' in navigator)) return reject({ kind: 'unsupported' });
      navigator.geolocation.getCurrentPosition(
        (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
        (error) => reject({ kind: error.code === 1 ? 'denied' : error.code === 3 ? 'timeout' : 'unavailable' }),
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
      );
    });
  }

  async function permissionState() {
    if (M.flags.geo) return 'prompt';
    if (!('geolocation' in navigator)) return 'unsupported';
    if (window.isSecureContext === false) return 'insecure';
    try {
      const status = await navigator.permissions.query({ name: 'geolocation' });
      return status.state; // granted | prompt | denied
    } catch (error) {
      return 'prompt';
    }
  }

  // ------------------------------------------------------------------ 화면

  let view = null; // 열려 있는 창 하나의 상태

  function alive(token) {
    return view && view.token === token;
  }

  function keywordOf(food) {
    return food.kw || food.name;
  }

  function codeOf(food) {
    return food.code === undefined ? 'FD6' : food.code;
  }

  function setScene(...nodes) {
    if (view.map) {
      view.map.destroy();
      view.map = null;
    }
    view.body.replaceChildren(...nodes);
    view.body.scrollTop = 0;
  }

  function open(food, body) {
    close();
    view = { food, body, token: 1, pos: null, label: '', radius: 1000, sort: 'distance', items: [], more: null, total: 0, map: null, activeId: '', widened: false };
    const token = view.token;
    sceneWaiting(M.t('준비하는 중'));
    permissionState().then((state) => {
      if (!alive(token)) return;
      if (state === 'granted') locate();
      else if (state === 'denied') sceneProblem('denied');
      else if (state === 'unsupported' || state === 'insecure') sceneProblem(state);
      else sceneAsk();
    });
  }

  function close() {
    if (!view) return;
    if (view.map) view.map.destroy();
    view = null;
  }

  // 1. 위치를 써도 되는지 묻기
  function sceneAsk() {
    const food = view.food;
    setScene(
      h(
        'div',
        { class: 'flow' },
        M.mascot({ prop: '📍', size: 128 }),
        h('h3', { class: 'flow-title', text: M.t('정확한 위치를 확인해도 될까요?') }),
        h('p', { class: 'flow-text' }, M.t('_loc_intro', { dish: M.foodName(food) })),
        h(
          'div',
          { class: 'flow-actions' },
          h('button', { type: 'button', class: 'btn btn-go', onclick: locate }, h('span', { class: 'btn-ico', 'aria-hidden': 'true', text: '📍' }), M.t('좋아요, 내 주변에서 찾기')),
          h('button', { type: 'button', class: 'btn btn-minor', onclick: () => sceneManual('') }, M.t('동네 이름으로 찾을래요')),
        ),
        h('p', { class: 'flow-small', text: M.t('버튼을 누르면 브라우저가 한 번 더 물어봐요. “허용”을 눌러 주세요.') }),
      ),
    );
  }

  // 2. 찾는 중
  function sceneWaiting(text) {
    setScene(
      h(
        'div',
        { class: 'flow', role: 'status' },
        h('div', { class: 'radar', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('span', { class: 'radar-pin', text: '📍' })),
        h('h3', { class: 'flow-title' }, h('span', { class: 'dots', text: text })),
      ),
    );
  }

  function locate() {
    const token = ++view.token;
    sceneWaiting(M.t('위치를 확인하는 중'));
    getPosition().then(
      (pos) => alive(token) && located(pos, ''),
      (error) => alive(token) && sceneProblem((error && error.kind) || 'unavailable'),
    );
  }

  async function located(pos, label) {
    const token = ++view.token;
    view.pos = pos;
    view.label = label;
    sceneWaiting(M.t('_looking_nearby', { dish: M.foodName(view.food) }));
    const provider = await getProvider();
    if (!alive(token)) return;
    if (!provider) return sceneMapLinks(pos, label);
    view.provider = provider;
    sceneResults();
    if (!label) {
      provider.region(pos).then(
        (name) => {
          if (view && view.pos === pos && name) {
            view.label = name;
            paintWhere();
          }
        },
        () => {},
      );
    }
    runSearch(true);
  }

  // 3. 문제 안내
  const PROBLEMS = {
    denied: {
      title: '위치 권한이 꺼져 있어요',
      text: '주소창 왼쪽의 자물쇠(또는 설정) 아이콘을 눌러 “위치”를 허용으로 바꾼 뒤 다시 시도해 주세요. 동네 이름으로도 찾을 수 있어요.',
    },
    timeout: { title: '위치를 찾는 데 너무 오래 걸려요', text: '실내나 지하에서는 위치가 잘 안 잡힐 수 있어요. 다시 시도하거나 동네 이름으로 찾아 주세요.' },
    unavailable: { title: '지금은 위치를 알 수 없어요', text: '기기의 위치 기능이 꺼져 있는지 확인해 주세요. 동네 이름으로도 찾을 수 있어요.' },
    unsupported: { title: '이 브라우저는 위치 기능이 없어요', text: '동네 이름으로 찾아 드릴게요.' },
    insecure: { title: '이 주소에서는 위치를 쓸 수 없어요', text: '브라우저는 https 주소에서만 위치를 알려 줘요. 동네 이름으로 찾아 드릴게요.' },
  };

  function sceneProblem(kind) {
    const p = PROBLEMS[kind] || PROBLEMS.unavailable;
    const canRetry = kind !== 'unsupported' && kind !== 'insecure';
    setScene(
      h(
        'div',
        { class: 'flow' },
        M.mascot({ mood: 'sad', size: 120, motion: 'sway' }),
        h('h3', { class: 'flow-title', text: M.t(p.title) }),
        h('p', { class: 'flow-text', text: M.t(p.text) }),
        h(
          'div',
          { class: 'flow-actions' },
          canRetry && h('button', { type: 'button', class: 'btn btn-go', onclick: locate }, M.t('다시 시도하기')),
          h('button', { type: 'button', class: canRetry ? 'btn btn-minor' : 'btn btn-go', onclick: () => sceneManual('') }, M.t('동네 이름으로 찾기')),
        ),
      ),
    );
  }

  // 4. 동네 이름으로 찾기
  function sceneManual(message) {
    const input = h('input', {
      type: 'text',
      class: 'manual-input',
      placeholder: M.t('예: 강남역, 해운대, 전주 객사'),
      'aria-label': M.t('동네나 역 이름'),
      autocomplete: 'off',
      enterkeyhint: 'search',
    });
    const submit = async (event) => {
      event.preventDefault();
      const text = input.value.trim();
      if (!text) return input.focus();
      const token = ++view.token;
      sceneWaiting(M.t('_searching_area', { area: text }));
      const provider = await getProvider();
      if (!alive(token)) return;
      if (!provider) return sceneMapLinks(null, text);
      const found = await provider.geocode(text).catch(() => null);
      if (!alive(token)) return;
      if (!found) return sceneManual(M.t('_area_not_found', { area: text }));
      located({ lat: found.lat, lng: found.lng, accuracy: null }, found.label || text);
    };
    setScene(
      h(
        'div',
        { class: 'flow' },
        M.mascot({ mood: 'think', prop: '🔎', size: 120 }),
        h('h3', { class: 'flow-title', text: M.t('어느 동네에서 찾을까요?') }),
        h('p', { class: 'flow-text', text: message || M.t('동네, 역, 건물 이름을 적어 주세요.') }),
        h('form', { class: 'manual', onsubmit: submit }, input, h('button', { type: 'submit', class: 'btn btn-yellow' }, M.t('찾기'))),
        !M.flags.geo && 'geolocation' in navigator && h('button', { type: 'button', class: 'btn btn-minor', onclick: locate }, M.t('내 위치로 찾기')),
      ),
    );
    input.focus();
  }

  // 5-가. 지도 사이트로 안내 (카카오 키가 없을 때)
  function sceneMapLinks(pos, area) {
    const food = view.food;
    const query = (area && !pos ? area + ' ' : '') + keywordOf(food) + ' 맛집';
    const links = M.mapLinks(query, pos);
    const link = (cls, href, label) => h('a', { class: 'btn ' + cls, href, target: '_blank', rel: 'noopener' }, label, h('span', { 'aria-hidden': 'true', text: ' ↗' }));
    const local = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
    let note = null;
    if (providerProblem === 'sdk') {
      note = M.t('지금은 이 화면 안에 가게 목록을 불러올 수 없어서 지도로 안내해요.') + (local ? ' (관리자 안내: 카카오 키와 등록한 사이트 주소를 확인하세요. 자세한 내용은 개발자 도구 콘솔에 있습니다.)' : '');
    } else if (local) {
      note = '관리자 안내: js/config.js 에 카카오 JavaScript 키를 넣으면 이 자리에 가게 목록과 지도가 바로 나옵니다. 주소 뒤에 ?demo 를 붙이면 가짜 자료로 그 화면을 미리 볼 수 있어요.';
    }
    setScene(
      h(
        'div',
        { class: 'flow' },
        M.mascot({ mood: 'wow', prop: '🗺️', size: 124, motion: 'hop' }),
        h('h3', { class: 'flow-title', text: pos ? M.t('위치를 확인했어요!') : M.t('_near_area', { area }) }),
        h('p', { class: 'flow-text' }, M.t('_map_intro', { dish: M.foodName(food) })),
        pos && pos.accuracy > 500 && h('p', { class: 'flow-small', text: M.t('_accuracy', { x: M.formatDistance(pos.accuracy) }) }),
        h('div', { class: 'maplinks' }, link('btn-kakao', links.kakao, M.t('카카오맵에서 보기')), link('btn-naver', links.naver, M.t('네이버 지도에서 보기')), link('btn-google', links.google, M.t('구글 지도에서 보기'))),
        h('button', { type: 'button', class: 'btn btn-minor', onclick: () => sceneManual('') }, M.t('다른 동네에서 찾기')),
        note && h('p', { class: 'admin-note', text: note }),
      ),
    );
  }

  // 5-나. 목록과 지도
  function sceneResults() {
    const seg = (kind, options, label) =>
      h(
        'div',
        { class: 'seg', role: 'group', 'aria-label': label, dataset: { kind } },
        options.map(([value, text]) =>
          h('button', { type: 'button', class: 'seg-btn', dataset: { value: String(value) }, 'aria-pressed': 'false', onclick: () => changeOption(kind, value) }, text),
        ),
      );
    view.el = {
      where: h('p', { class: 'pl-where' }),
      mapBox: h('div', { class: 'pl-map' }),
      count: h('p', { class: 'pl-count', 'aria-live': 'polite' }),
      list: h('ol', { class: 'pl-list' }),
      more: h('button', { type: 'button', class: 'btn btn-minor pl-more', hidden: true, onclick: loadMore }, M.t('더 보기')),
      controls: h(
        'div',
        { class: 'pl-controls' },
        seg('radius', RADII.map((r) => [r, radiusText(r)]), M.t('찾을 거리')),
        seg('sort', [['distance', M.t('가까운 순')], ['accuracy', M.t('관련도 순')]], M.t('정렬')),
      ),
    };
    const links = M.mapLinks(keywordOf(view.food) + ' 맛집', view.pos);
    const chip = (href, text) => h('a', { class: 'link-chip', href, target: '_blank', rel: 'noopener' }, text + ' ↗');
    setScene(
      h(
        'div',
        { class: 'pl' },
        h('div', { class: 'pl-top' }, view.el.where, view.el.controls),
        h('div', { class: 'pl-layout' }, view.el.mapBox, h('div', { class: 'pl-side' }, view.el.count, view.el.list, view.el.more)),
        h(
          'div',
          { class: 'pl-foot' },
          h('span', { text: M.t('다른 지도에서도 보기') }),
          chip(links.kakao, M.t('카카오맵')),
          chip(links.naver, M.t('네이버 지도')),
          chip(links.google, M.t('구글 지도')),
          h('button', { type: 'button', class: 'link-chip', onclick: () => sceneManual('') }, M.t('다른 동네에서 찾기')),
        ),
      ),
    );
    view.map = view.provider.map(view.el.mapBox, view.pos);
    view.map.onPick((id) => setActive(id, true));
    // 창이 올라오는 동안 지도가 크기를 잘못 재는 일이 있어 한 번 더 맞춘다.
    setTimeout(() => view && view.map && view.map.resize(), 450);
    paintWhere();
    paintOptions();
  }

  function paintWhere() {
    if (!view || !view.el) return;
    const accuracy = view.pos && view.pos.accuracy;
    view.el.where.replaceChildren(
      ...[
        h('span', { 'aria-hidden': 'true', text: '📍 ' }),
        h('b', { text: view.label || M.t('내 위치') }),
        M.t(' 근처'),
        view.provider && view.provider.name === 'demo' && h('span', { class: 'demo-badge', text: M.t('데모 자료') }),
        accuracy > 500 && h('small', { text: M.t('_accuracy_short', { x: M.formatDistance(accuracy) }) }),
      ].filter(Boolean),
    );
  }

  function paintOptions() {
    for (const button of M.$$('.seg-btn', view.el.controls)) {
      const kind = button.parentElement.dataset.kind;
      button.setAttribute('aria-pressed', String(button.dataset.value === String(kind === 'radius' ? view.radius : view.sort)));
    }
  }

  function changeOption(kind, value) {
    if (kind === 'radius') view.radius = value;
    else view.sort = value;
    view.widened = false;
    paintOptions();
    runSearch(false);
  }

  /** @param {boolean} auto 처음 찾을 때만 true. 결과가 적으면 알아서 더 넓게 찾는다. */
  async function runSearch(auto) {
    const token = ++view.token;
    const food = view.food;
    view.el.count.textContent = M.t('찾는 중…');
    view.el.more.hidden = true;
    view.el.list.replaceChildren(...[0, 1, 2, 3].map(() => h('li', { class: 'sk', 'aria-hidden': 'true' })));
    let radius = view.radius;
    let result;
    try {
      for (;;) {
        result = await view.provider.search({ keyword: keywordOf(food), code: codeOf(food), pos: view.pos, radius, sort: view.sort });
        if (!alive(token)) return;
        const index = RADII.indexOf(radius);
        if (!auto || result.items.length >= 3 || index === RADII.length - 1) break;
        radius = RADII[index + 1];
      }
    } catch (error) {
      if (!alive(token)) return;
      console.warn('[오늘 메뉴는?] 가게 검색에 실패했습니다.', error);
      view.el.list.replaceChildren();
      view.el.count.replaceChildren(
        M.t('가게 목록을 불러오지 못했어요. 아래 ‘다른 지도에서도 보기’로 바로 찾아볼 수 있어요. '),
        h('button', { type: 'button', class: 'link-chip', onclick: () => runSearch(auto) }, M.t('다시 시도')),
      );
      return;
    }
    view.widened = auto && radius !== view.radius;
    view.radius = radius;
    view.items = result.items;
    view.more = result.more;
    view.total = result.total;
    view.activeId = '';
    paintOptions();
    paintList();
  }

  async function loadMore() {
    if (!view.more) return;
    const token = view.token;
    view.el.more.disabled = true;
    try {
      const next = await view.more();
      if (!alive(token)) return;
      view.items = view.items.concat(next.items);
      view.more = next.more;
      paintList(true);
    } catch (error) {
      if (alive(token)) M.toast(M.t('더 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.'));
    } finally {
      if (alive(token)) view.el.more.disabled = false;
    }
  }

  function paintList(keepScroll) {
    const food = view.food;
    const items = view.items;
    const range = radiusText(view.radius);
    if (!items.length) {
      const index = RADII.indexOf(view.radius);
      view.el.count.textContent = '';
      view.el.list.replaceChildren(
        h(
          'li',
          { class: 'flow' },
          M.mascot({ mood: 'sad', size: 104, motion: 'sway' }),
          h('h3', { class: 'flow-title', text: M.t('_near_empty', { range, dish: M.foodName(food) }) }),
          h(
            'div',
            { class: 'flow-actions' },
            index < RADII.length - 1 && h('button', { type: 'button', class: 'btn btn-yellow', onclick: () => changeOption('radius', RADII[index + 1]) }, M.t('_widen', { range: radiusText(RADII[index + 1]) })),
            h('button', { type: 'button', class: 'btn btn-minor', onclick: () => M.app.draw(true) }, M.t('다른 메뉴 뽑기')),
          ),
        ),
      );
      view.el.more.hidden = true;
      view.map.show([]);
      return;
    }
    const totalText = view.total > items.length ? M.t('_count_total_more', { total: view.total, shown: items.length }) : M.t('_count_total', { n: items.length });
    view.el.count.textContent = (view.widened ? M.t('_widened_prefix', { range }) : M.t('_range_prefix', { range })) + totalText + '.';
    view.el.list.replaceChildren(
      ...items.map((item, index) => {
        const dist = item.distance == null ? '' : M.formatDistance(item.distance);
        const meta = [item.category, M.walkTime(item.distance)].filter(Boolean).join(' · ');
        return h(
          'li',
          { class: 'pl-item', dataset: { id: item.id }, vars: { '--i': String(keepScroll ? 0 : index) } },
          h(
            'button',
            { type: 'button', class: 'pl-main', onclick: () => setActive(item.id, false) },
            h('span', { class: 'pl-num', 'aria-hidden': 'true', text: String(index + 1) }),
            h(
              'span',
              { class: 'pl-info' },
              h('b', { class: 'pl-name', text: item.name }),
              h('span', { class: 'pl-meta' }, dist && h('b', { text: dist }), dist && meta ? ' · ' : '', meta),
              item.address && h('span', { class: 'pl-addr', text: item.address }),
            ),
          ),
          h(
            'div',
            { class: 'pl-links' },
            item.url && h('a', { class: 'link-chip', href: item.url, target: '_blank', rel: 'noopener' }, M.t('가게 정보·후기') + ' ↗'),
            h('a', { class: 'link-chip', href: 'https://map.kakao.com/link/to/' + encodeURIComponent(item.name.replace(/,/g, ' ')) + ',' + item.lat + ',' + item.lng, target: '_blank', rel: 'noopener' }, M.t('길찾기') + ' ↗'),
            /^[\d\-+() ]{7,}$/.test(item.phone) && h('a', { class: 'link-chip', href: 'tel:' + item.phone.replace(/[^\d+]/g, '') }, M.t('전화') + ' ' + item.phone),
          ),
        );
      }),
    );
    view.el.more.hidden = !view.more;
    view.map.show(items);
    if (view.activeId) setActive(view.activeId, false);
  }

  function setActive(id, fromMap) {
    view.activeId = id;
    for (const li of M.$$('.pl-item', view.el.list)) {
      const on = li.dataset.id === id;
      li.classList.toggle('is-on', on);
      if (on && fromMap) li.scrollIntoView({ block: 'nearest', behavior: M.reducedMotion() ? 'auto' : 'smooth' });
    }
    view.map.focus(id);
  }

  M.places = { open, close };
})((window.MENU = window.MENU || {}));
