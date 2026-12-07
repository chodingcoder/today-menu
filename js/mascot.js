/*
 * 안내 캐릭터 "냠이". 요리 모자를 쓴 찐빵처럼 생겼다.
 * 표정(mood)과 손에 든 물건(prop)만 바꿔서 여러 장면에 쓴다.
 */
(function (M) {
  'use strict';

  const INK = '#2A1A12';

  const SVG =
    '<svg viewBox="0 0 200 210" focusable="false" aria-hidden="true">' +
    // 그림자
    '<ellipse class="m-shadow" cx="100" cy="198" rx="54" ry="8" fill="rgba(42,26,18,.16)"/>' +
    '<g class="m-body">' +
    // 발
    '<ellipse cx="76" cy="186" rx="15" ry="9" fill="#FFE2A8" stroke="' + INK + '" stroke-width="5"/>' +
    '<ellipse cx="124" cy="186" rx="15" ry="9" fill="#FFE2A8" stroke="' + INK + '" stroke-width="5"/>' +
    // 팔
    '<path class="m-arm m-arm-l" d="M36 128 C20 122 14 108 18 98" fill="none" stroke="' + INK + '" stroke-width="6" stroke-linecap="round"/>' +
    '<path class="m-arm m-arm-r" d="M164 128 C180 122 186 108 182 98" fill="none" stroke="' + INK + '" stroke-width="6" stroke-linecap="round"/>' +
    // 몸
    '<path d="M100 62 C148 62 172 96 172 130 C172 168 144 184 100 184 C56 184 28 168 28 130 C28 96 52 62 100 62Z" fill="#FFFDF7" stroke="' + INK + '" stroke-width="6" stroke-linejoin="round"/>' +
    '<path d="M46 138 C46 162 68 174 100 174" fill="none" stroke="#F3E6CC" stroke-width="8" stroke-linecap="round"/>' +
    // 요리 모자
    '<path d="M62 70 C40 66 38 36 62 36 C64 16 96 12 104 30 C118 14 150 24 142 46 C160 52 152 74 136 70 Z" fill="#FFFFFF" stroke="' + INK + '" stroke-width="6" stroke-linejoin="round"/>' +
    '<rect x="62" y="62" width="76" height="16" rx="8" fill="#FF6B4A" stroke="' + INK + '" stroke-width="6"/>' +
    // 볼
    '<ellipse cx="62" cy="136" rx="11" ry="8" fill="#FF9FB2" opacity=".85"/>' +
    '<ellipse cx="138" cy="136" rx="11" ry="8" fill="#FF9FB2" opacity=".85"/>' +
    // 눈
    '<g class="m-eyes">' +
    '<ellipse cx="80" cy="118" rx="6.5" ry="8.5" fill="' + INK + '"/><circle cx="82.5" cy="114.5" r="2.4" fill="#FFF"/>' +
    '<ellipse cx="120" cy="118" rx="6.5" ry="8.5" fill="' + INK + '"/><circle cx="122.5" cy="114.5" r="2.4" fill="#FFF"/>' +
    '</g>' +
    // 입: 표정마다 하나만 보인다
    '<path class="m-mouth m-smile" d="M88 136 Q100 148 112 136" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>' +
    '<g class="m-mouth m-wow"><path d="M86 134 Q100 132 114 134 Q112 156 100 156 Q88 156 86 134Z" fill="#7A2E2E" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/><path d="M92 149 Q100 143 108 149 Q104 154 100 154 Q96 154 92 149Z" fill="#FF8FA3"/></g>' +
    '<ellipse class="m-mouth m-think" cx="103" cy="141" rx="5" ry="4" fill="' + INK + '"/>' +
    '<path class="m-mouth m-sad" d="M88 146 Q100 136 112 146" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>' +
    '</g>' +
    '</svg>';

  /**
   * @param {{mood?: 'smile'|'wow'|'think'|'sad', prop?: string, size?: number, motion?: string}} [options]
   */
  M.mascot = function (options) {
    const o = Object.assign({ mood: 'smile', prop: '', motion: 'bob' }, options);
    const el = M.h('div', { class: 'mascot is-' + o.mood + ' m-' + o.motion, 'aria-hidden': 'true', html: SVG });
    if (o.size) el.style.setProperty('--m-size', o.size + 'px');
    if (o.prop) el.append(M.h('span', { class: 'mascot-prop', text: o.prop }));
    return el;
  };

  M.setMood = function (el, mood) {
    if (!el) return;
    el.classList.remove('is-smile', 'is-wow', 'is-think', 'is-sad');
    el.classList.add('is-' + mood);
  };
})((window.MENU = window.MENU || {}));
