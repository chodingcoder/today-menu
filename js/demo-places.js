/*
 * 데모용 가게 자료. 주소 뒤에 ?demo 를 붙였을 때만 불러온다.
 *
 * 카카오 키 없이도 "목록과 지도" 화면이 어떻게 보이는지 확인하려고 만든 가짜 자료다.
 * 가게 이름·주소·거리는 모두 지어낸 것이고, 화면에도 "데모 자료"라고 표시된다.
 * 실제 서비스에서는 js/places.js 의 카카오 제공자가 이 자리를 대신한다.
 */
(function (M) {
  'use strict';

  const { h } = M;
  const PAGE = 15;
  const FRONT = ['할매', '골목', '원조', '우리동네', '소문난', '옛날', '시장', '복실이네', '삼대째', '달빛', '모퉁이', '학교 앞', '사거리', '든든', '오늘도', '한입', '동네 으뜸', '바삭', '뜨끈', '맛나', '단골', '새벽', '언덕 위', '기찻길'];
  const BACK = ['집', '식당', '본점', '연구소', '가게', '한 그릇', '명가', '마을', '공방', '상회', '주방', '식탁'];
  const STREETS = ['데모로', '맛있는길', '든든로', '골목길', '배꼽로', '한입길'];

  // 같은 검색어에는 늘 같은 결과가 나오도록 씨앗을 쓰는 난수
  function seeded(text) {
    let a = 2166136261;
    for (const ch of text) a = Math.imul(a ^ ch.codePointAt(0), 16777619);
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeShops(keyword, pos) {
    const rand = seeded(keyword);
    const shops = [];
    for (let i = 0; i < 38; i++) {
      // 가까운 곳에 더 많이 몰리게
      const distance = Math.round(70 + Math.pow(rand(), 2.2) * 15000);
      const bearing = rand() * Math.PI * 2;
      const lat = pos.lat + (distance * Math.cos(bearing)) / 110540;
      const lng = pos.lng + (distance * Math.sin(bearing)) / (111320 * Math.cos((pos.lat * Math.PI) / 180));
      const front = FRONT[Math.floor(rand() * FRONT.length)];
      const back = BACK[Math.floor(rand() * BACK.length)];
      shops.push({
        id: 'demo-' + i,
        name: front + ' ' + keyword + ' ' + back,
        category: keyword,
        distance,
        address: '데모시 가짜구 ' + STREETS[Math.floor(rand() * STREETS.length)] + ' ' + (1 + Math.floor(rand() * 98)),
        phone: '',
        url: '',
        lat,
        lng,
        score: rand(),
      });
    }
    return shops;
  }

  function search(query) {
    const all = makeShops(query.keyword, query.pos).filter((s) => s.distance <= query.radius);
    all.sort(query.sort === 'accuracy' ? (a, b) => b.score - a.score : (a, b) => a.distance - b.distance);
    const page = (from) => ({
      items: all.slice(from, from + PAGE),
      total: all.length,
      more: from + PAGE < all.length ? () => M.wait(450).then(() => page(from + PAGE)) : null,
    });
    return M.wait(700).then(() => page(0));
  }

  function map(el, pos) {
    const board = h('div', { class: 'demo-map' });
    el.replaceChildren(board);
    const pins = new Map();
    let pick = () => {};
    return {
      show(items) {
        pins.clear();
        const reach = Math.max(300, ...items.map((item) => item.distance || 0)) * 1.12;
        const me = h('div', { class: 'me-dot', title: '내 위치' });
        me.style.left = '50%';
        me.style.top = '50%';
        board.replaceChildren(
          me,
          ...items.map((item, index) => {
            const east = (item.lng - pos.lng) * 111320 * Math.cos((pos.lat * Math.PI) / 180);
            const north = (item.lat - pos.lat) * 110540;
            const pin = M.pinElement(item, index, () => pick(item.id));
            pin.style.left = 50 + (east / reach) * 45 + '%';
            pin.style.top = 50 - (north / reach) * 40 + '%';
            pins.set(item.id, pin);
            return pin;
          }),
        );
      },
      focus(id) {
        for (const [key, pin] of pins) {
          pin.classList.toggle('is-on', key === id);
          pin.style.zIndex = key === id ? '5' : '';
        }
      },
      onPick(fn) {
        pick = fn;
      },
      resize() {},
      destroy() {
        pins.clear();
        el.replaceChildren();
      },
    };
  }

  M.demoPlaces = {
    name: 'demo',
    ready: () => M.wait(200),
    region: () => M.wait(300).then(() => '데모 동네'),
    geocode: (text) => M.wait(500).then(() => ({ lat: 37.5665, lng: 126.978, label: text })),
    search,
    map,
  };
})((window.MENU = window.MENU || {}));
