/*
 * 화면 흐름.
 *
 *   #/                        처음 화면
 *   #/menu/<id>               결과 무대 ("오늘 점심 메뉴는 ○○이다!!")
 *   #/menu/<id>/places        주변 맛집 창
 *   #/menu/<id>/recipe        레시피 창
 *
 * 주소가 곧 상태라서 뒤로 가기와 링크 공유가 그대로 동작한다.
 */
(function (M) {
  'use strict';

  const { $, $$, h } = M;
  const MEAL = { lunch: '점심', dinner: '저녁' };
  const BUBBLES = [
    '배꼽시계 울렸죠? 제가 골라 드릴게요!',
    '고민은 그만! 버튼 한 번이면 끝나요.',
    '오늘은 뭐가 당기세요?',
    '먹고 싶은 게 있으면 아래에서 콕 눌러요.',
    '종류를 고르면 그 안에서만 뽑아 드려요.',
  ];

  const state = {
    meal: 'lunch',
    cats: new Set(), // 비어 있으면 전체
    recent: [], // 최근에 본 메뉴 id, 새것이 앞
    current: null, // 무대에 올라와 있는 음식
    pendingMode: null, // 다음 무대를 어떻게 열지: 'draw' | 'pick'
    stageRun: 0,
    sheetKey: '',
    sheetPushed: false,
    lines: [],
  };

  const el = {};

  // ------------------------------------------------------------------ 끼니

  function autoMeal() {
    const hour = new Date().getHours();
    return hour >= 4 && hour < 15 ? 'lunch' : 'dinner';
  }

  function setMeal(meal, byUser) {
    const changed = state.meal !== meal;
    state.meal = meal;
    if (byUser) M.store.set('meal', { value: meal, day: new Date().toDateString() });
    for (const button of $$('.meal-btn')) button.setAttribute('aria-pressed', String(button.dataset.meal === meal));
    el.heroMeal.textContent = MEAL[meal];
    if (changed) {
      el.heroMeal.classList.remove('is-flip');
      void el.heroMeal.offsetWidth; // 애니메이션 다시 시작
      el.heroMeal.classList.add('is-flip');
    }
    if (state.current) paintVerdictText(state.current);
    updateTitle();
  }

  // ------------------------------------------------------------------ 종류 고르기

  function pool() {
    return state.cats.size ? M.foods.filter((food) => state.cats.has(food.cat)) : M.foods;
  }

  function renderChips() {
    const chip = (id, name, emoji, color) =>
      h(
        'button',
        {
          type: 'button',
          class: 'chip',
          dataset: { cat: id },
          'aria-pressed': 'false',
          vars: color ? { '--c1': color } : null,
          onclick: () => toggleCat(id),
        },
        h('span', { class: 'chip-emoji', 'aria-hidden': 'true', text: emoji }),
        name,
      );
    el.chips.replaceChildren(chip('all', '전체', '✨'), ...M.categories.map((cat) => chip(cat.id, cat.name, cat.emoji, cat.c1)));
  }

  function toggleCat(id) {
    if (id === 'all') state.cats.clear();
    else if (state.cats.has(id)) state.cats.delete(id);
    else state.cats.add(id);
    if (state.cats.size === M.categories.length) state.cats.clear();
    M.store.set('cats', Array.from(state.cats));
    syncCats();
  }

  function syncCats() {
    for (const chip of $$('.chip', el.chips)) {
      const id = chip.dataset.cat;
      chip.setAttribute('aria-pressed', String(id === 'all' ? state.cats.size === 0 : state.cats.has(id)));
    }
    const count = pool().length;
    if (state.cats.size) {
      const names = M.categories.filter((cat) => state.cats.has(cat.id)).map((cat) => cat.name);
      const label = names.length > 2 ? names.slice(0, 2).join(', ') + ' 외 ' + (names.length - 2) + '종류' : names.join(', ');
      el.heroCount.textContent = label + ' ' + count + '가지 중에서 뽑아요';
    } else {
      el.heroCount.textContent = count + '가지 메뉴 중 하나를 골라 드려요';
    }
    renderGroups();
  }

  // ------------------------------------------------------------------ 직접 고르기

  function renderGroups() {
    const query = el.q.value.trim();
    const groups = [];
    let index = 0;
    for (const cat of M.categories) {
      // 검색 중에는 고른 종류와 상관없이 전체에서 찾는다.
      if (!query && state.cats.size && !state.cats.has(cat.id)) continue;
      const foods = M.foods.filter((food) => food.cat === cat.id && M.matchFood(food, query));
      if (!foods.length) continue;
      groups.push(
        h(
          'section',
          { class: 'group', vars: { '--c1': cat.c1, '--c2': cat.c2 } },
          h(
            'h3',
            { class: 'group-title' },
            h('span', { class: 'chip-emoji', 'aria-hidden': 'true', text: cat.emoji }),
            cat.name,
            h('span', { class: 'group-count', text: foods.length + '가지' }),
          ),
          h(
            'div',
            { class: 'grid' },
            foods.map((food) =>
              h(
                'button',
                { type: 'button', class: 'food', vars: { '--i': String(index++ % 18) }, onclick: () => showFood(food, 'pick') },
                h('span', { class: 'food-emoji', 'aria-hidden': 'true', text: food.emoji }),
                h('span', { class: 'food-name', text: food.name }),
              ),
            ),
          ),
        ),
      );
    }
    if (!groups.length) {
      groups.push(h('p', { class: 'empty' }, '‘' + query + '’ 메뉴는 아직 없어요. 다른 이름으로 찾아볼까요?'));
    }
    el.groups.replaceChildren(...groups);
  }

  // ------------------------------------------------------------------ 최근 메뉴

  function pushRecent(id) {
    state.recent = [id, ...state.recent.filter((x) => x !== id)].slice(0, 6);
    M.store.set('recent', state.recent);
    renderRecent();
  }

  function renderRecent() {
    const foods = state.recent.map((id) => M.foodById[id]).filter(Boolean);
    el.recent.hidden = foods.length === 0;
    el.recentList.replaceChildren(
      ...foods.map((food) =>
        h('button', { type: 'button', class: 'recent-item', onclick: () => showFood(food, 'pick') }, food.emoji + ' ' + food.name),
      ),
    );
  }

  // ------------------------------------------------------------------ 뽑기

  function draw(replace) {
    const all = pool();
    // 방금 나온 메뉴가 또 나오면 김이 빠지니 최근 것은 잠시 뺀다.
    const skip = state.recent.slice(0, Math.min(5, all.length - 1));
    const candidates = all.filter((food) => !skip.includes(food.id));
    const list = candidates.length ? candidates : all;
    showFood(list[Math.floor(Math.random() * list.length)], 'draw', replace);
  }

  function showFood(food, mode, replace) {
    state.pendingMode = mode;
    go('#/menu/' + food.id, replace);
  }

  // ------------------------------------------------------------------ 주소

  function go(hash, replace) {
    if (location.hash === hash) {
      route();
      return;
    }
    if (replace) {
      history.replaceState(null, '', hash);
      route();
    } else {
      location.hash = hash;
    }
  }

  function parseHash() {
    const m = /^#\/menu\/([a-z0-9-]+)(?:\/(places|recipe))?$/.exec(location.hash);
    if (!m || !M.foodById[m[1]]) return null;
    return { food: M.foodById[m[1]], panel: m[2] || '' };
  }

  function route() {
    const r = parseHash();
    if (!r) {
      closeSheet();
      hideStage();
      state.pendingMode = null;
      state.sheetPushed = false;
      updateTitle();
      return;
    }
    const mode = state.pendingMode;
    state.pendingMode = null;
    if (state.current !== r.food || el.stage.hidden || mode) playStage(r.food, mode || 'link');
    if (r.panel) openSheet(r.food, r.panel);
    else {
      closeSheet();
      state.sheetPushed = false;
    }
    updateTitle();
  }

  function updateTitle() {
    const food = state.current;
    document.title = food
      ? '오늘 ' + MEAL[state.meal] + ' 메뉴는 ' + M.ida(food.name) + '!! · 오늘 메뉴는?'
      : '오늘 메뉴는? · 점심·저녁 메뉴 랜덤 뽑기';
  }

  // ------------------------------------------------------------------ 결과 무대

  function units(text) {
    let total = 0;
    for (const ch of text) total += /[!?.,]/.test(ch) ? 0.42 : ch === ' ' ? 0.32 : 1;
    return total;
  }

  /** 이름을 한 줄 또는 두 줄로 나눈다. 좁은 화면에서 글자가 너무 작아지지 않게 한다. */
  function layoutName(name, width) {
    const suffix = (M.hasBatchim(name) ? '이다' : '다') + '!!';
    const full = name + suffix;
    const sizeFor = (u) => width / (u + 0.6);
    if (sizeFor(units(full)) >= 50) return [full];
    const words = name.split(' ');
    if (words.length > 1) {
      let best = null;
      for (let i = 1; i < words.length; i++) {
        const lines = [words.slice(0, i).join(' '), words.slice(i).join(' ') + suffix];
        const worst = Math.max(units(lines[0]), units(lines[1]));
        if (!best || worst < best.worst) best = { worst, lines };
      }
      return best.lines;
    }
    return [name, suffix];
  }

  function fitVerdict() {
    if (!state.current || el.stage.hidden) return;
    const width = el.stageInner.clientWidth - 40;
    const lines = layoutName(state.current.name, width);
    if (lines.join('\n') !== state.lines.join('\n')) {
      state.lines = lines;
      let index = 0;
      el.verdictName.replaceChildren(
        ...lines.map((line) =>
          h(
            'span',
            { class: 'line' },
            Array.from(line).map((ch) =>
              ch === ' ' ? ' ' : h('span', { class: ch === '!' ? 'ch bang' : 'ch', vars: { '--i': String(index++) }, text: ch }),
            ),
          ),
        ),
      );
    }
    const longest = Math.max(...lines.map(units));
    const size = Math.max(26, Math.min(118, width / (longest + 0.6)));
    el.verdict.style.setProperty('--fit', size.toFixed(1) + 'px');
  }

  function paintVerdictText(food) {
    el.verdictPre.textContent = '오늘 ' + MEAL[state.meal] + ' 메뉴는';
    el.verdict.setAttribute('aria-label', '오늘 ' + MEAL[state.meal] + ' 메뉴는 ' + M.ida(food.name) + '!!');
  }

  function setTicker(food) {
    el.tickerEmoji.textContent = food.emoji;
    el.tickerName.textContent = food.name;
    if (el.ticker.animate && !M.reducedMotion()) {
      el.ticker.animate(
        [
          { transform: 'translateY(-34%) scale(0.92)', opacity: 0.2 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 110, easing: 'ease-out' },
      );
    }
  }

  async function playStage(food, mode) {
    const run = ++state.stageRun;
    const cat = M.catById[food.cat];
    state.current = food;
    state.lines = [];

    el.stage.style.setProperty('--c1', cat.c1);
    el.stage.style.setProperty('--c2', cat.c2);
    el.stage.dataset.phase = 'shuffle';
    el.dishEmoji.textContent = food.emoji;
    el.verdictCat.textContent = cat.emoji + ' ' + cat.name;
    el.verdictSay.textContent = food.line;
    el.goPlacesText.replaceChildren('주변 ', h('b', { text: food.name }), ' 맛집 알아보기');
    el.verdictName.replaceChildren();
    paintVerdictText(food);

    if (el.stage.hidden) {
      el.stage.hidden = false;
    } else {
      // 무대가 이미 떠 있으면(다시 뽑기) 들어오는 연출을 다시 튼다.
      el.stage.style.animation = 'none';
      void el.stage.offsetWidth;
      el.stage.style.animation = '';
    }
    document.body.classList.add('is-locked');
    el.home.setAttribute('aria-hidden', 'true');
    el.home.inert = true;
    el.stage.scrollTop = 0;

    if (mode === 'draw') {
      // 이름이 휙휙 바뀌다가 점점 느려지며 멈춘다.
      const source = pool().length >= 6 ? pool() : M.foods;
      let delay = 55;
      let previous = null;
      for (let i = 0; i < 17; i++) {
        let pick = source[Math.floor(Math.random() * source.length)];
        if (pick === previous || pick === food) pick = source[(source.indexOf(pick) + 1) % source.length];
        previous = pick;
        setTicker(pick);
        await M.wait(delay);
        if (run !== state.stageRun) return;
        delay *= 1.12;
      }
      setTicker(food);
      await M.wait(260);
    } else {
      el.tickerEmoji.textContent = '';
      el.tickerName.textContent = mode === 'pick' ? '두구두구…' : '';
      await M.wait(mode === 'pick' ? 620 : 380);
    }
    if (run !== state.stageRun) return;

    el.stage.dataset.phase = 'reveal';
    fitVerdict();
    // 맛집·레시피 창이 이미 떠 있으면(링크로 바로 들어온 경우) 색종이가 글을 가리지 않게 건너뛴다.
    if (el.sheet.hidden) M.fx.confetti({ x: 0.5, y: 0.36 });
    pushRecent(food.id);
    updateTitle();
    await M.wait(700);
    if (run !== state.stageRun) return;
    // 창이 열려 있지 않을 때만 결과로 초점을 옮긴다.
    if (el.sheet.hidden) el.verdict.focus({ preventScroll: true });
  }

  function hideStage() {
    state.stageRun++;
    state.current = null;
    if (el.stage.hidden) return;
    el.stage.hidden = true;
    document.body.classList.remove('is-locked');
    el.home.removeAttribute('aria-hidden');
    el.home.inert = false;
  }

  // ------------------------------------------------------------------ 맛집·레시피 창

  function openSheet(food, panel) {
    const key = food.id + '/' + panel;
    if (state.sheetKey === key && !el.sheet.hidden) return;
    closePanels();
    state.sheetKey = key;
    el.sheetTitle.textContent = panel === 'places' ? '주변 ' + food.name + ' 맛집' : food.name + ' 레시피';
    el.sheetBody.replaceChildren();
    el.sheetBody.scrollTop = 0;
    el.sheet.hidden = false;
    el.stage.inert = true;
    requestAnimationFrame(() => requestAnimationFrame(() => el.sheet.classList.add('is-open')));
    (panel === 'places' ? M.places : M.recipe).open(food, el.sheetBody);
    el.sheetClose.focus({ preventScroll: true });
  }

  function closePanels() {
    M.places.close();
    M.recipe.close();
  }

  function closeSheet() {
    if (el.sheet.hidden) return;
    closePanels();
    state.sheetKey = '';
    el.stage.inert = false;
    el.sheet.classList.remove('is-open');
    const done = () => {
      if (!state.sheetKey) el.sheet.hidden = true;
    };
    if (M.reducedMotion()) done();
    else setTimeout(done, 380);
  }

  function requestCloseSheet() {
    const r = parseHash();
    if (state.sheetPushed) history.back();
    else go(r ? '#/menu/' + r.food.id : '#/', true);
  }

  function openPanel(panel) {
    if (!state.current) return;
    state.sheetPushed = true;
    go('#/menu/' + state.current.id + '/' + panel);
  }

  // ------------------------------------------------------------------ 공유

  async function share() {
    const food = state.current;
    if (!food) return;
    const text = '오늘 ' + MEAL[state.meal] + ' 메뉴는 ' + M.ida(food.name) + '!!';
    const url = location.href.split('#')[0].split('?')[0] + '#/menu/' + food.id;
    if (navigator.share) {
      try {
        await navigator.share({ title: '오늘 메뉴는?', text, url });
        return;
      } catch (error) {
        if (error && error.name === 'AbortError') return;
      }
    }
    M.toast((await M.copyText(text + ' ' + url)) ? '링크를 복사했어요. 붙여 넣어 보내 보세요!' : '복사하지 못했어요. 주소창의 주소를 복사해 주세요.');
  }

  // ------------------------------------------------------------------ 시작

  function init() {
    Object.assign(el, {
      home: $('#home'),
      heroMeal: $('#hero-meal'),
      heroCount: $('#hero-count'),
      bubble: $('#hero-bubble'),
      chips: $('#cat-chips'),
      q: $('#q'),
      groups: $('#food-groups'),
      recent: $('#recent'),
      recentList: $('#recent-list'),
      fab: $('#fab'),
      draw: $('#draw'),
      stage: $('#stage'),
      stageInner: $('.stage-inner'),
      ticker: $('#ticker'),
      tickerEmoji: $('#ticker-emoji'),
      tickerName: $('#ticker-name'),
      dishEmoji: $('#dish-emoji'),
      verdict: $('#verdict'),
      verdictPre: $('#verdict-pre'),
      verdictName: $('#verdict-name'),
      verdictCat: $('#verdict-cat'),
      verdictSay: $('#verdict-say'),
      goPlacesText: $('#go-places-text'),
      sheet: $('#sheet'),
      sheetTitle: $('#sheet-title'),
      sheetBody: $('#sheet-body'),
      sheetClose: $('#sheet-close'),
    });

    if (M.flags.fast) document.documentElement.classList.add('fast');

    $('#hero-mascot').append(M.mascot());

    // 기기에 남겨 둔 선택 되살리기
    const savedMeal = M.store.get('meal', null);
    state.meal = savedMeal && savedMeal.day === new Date().toDateString() && MEAL[savedMeal.value] ? savedMeal.value : autoMeal();
    for (const id of M.store.get('cats', [])) if (M.catById[id]) state.cats.add(id);
    state.recent = M.store.get('recent', []).filter((id) => M.foodById[id]);

    renderChips();
    setMeal(state.meal, false);
    syncCats();
    renderRecent();

    if (M.config.repoUrl && /^https:\/\//.test(M.config.repoUrl)) {
      const link = $('#repo-link');
      link.href = M.config.repoUrl;
      link.hidden = false;
    }

    // 처음 화면
    for (const button of $$('.meal-btn')) button.addEventListener('click', () => setMeal(button.dataset.meal, true));
    el.draw.addEventListener('click', () => draw(false));
    el.fab.addEventListener('click', () => draw(false));
    el.q.addEventListener('input', renderGroups);

    let bubbleIndex = 0;
    setInterval(() => {
      if (document.hidden || !el.stage.hidden) return;
      bubbleIndex = (bubbleIndex + 1) % BUBBLES.length;
      el.bubble.textContent = BUBBLES[bubbleIndex];
      el.bubble.classList.remove('is-swap');
      void el.bubble.offsetWidth;
      el.bubble.classList.add('is-swap');
    }, 4200);

    // 뽑기 버튼이 화면 밖으로 나가면 떠 있는 버튼을 보여 준다.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        el.fab.hidden = entries[0].isIntersecting;
      }).observe(el.draw);
    }

    // 결과 무대
    $('#go-places').addEventListener('click', () => openPanel('places'));
    $('#go-recipe').addEventListener('click', () => openPanel('recipe'));
    $('#again').addEventListener('click', () => draw(true));
    $('#share').addEventListener('click', share);
    $('#to-home').addEventListener('click', () => go('#/'));
    $('#stage-home').addEventListener('click', () => go('#/'));

    // 창
    el.sheetClose.addEventListener('click', requestCloseSheet);
    $('#sheet-backdrop').addEventListener('click', requestCloseSheet);
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (!el.sheet.hidden) requestCloseSheet();
      else if (!el.stage.hidden) go('#/');
    });

    window.addEventListener('hashchange', route);
    window.addEventListener('resize', fitVerdict);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitVerdict);

    // 다른 파일에서 쓰는 통로
    M.app = { draw, showFood, go };

    route();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})((window.MENU = window.MENU || {}));
