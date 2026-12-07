/*
 * 집에서 만드는 레시피.
 *
 * 레시피는 미리 조사해서 js/recipes/<종류>.js 에 넣어 두었다. 버튼을 누르면 그 종류의 파일 하나만 불러와 바로 보여 준다.
 * (그때그때 인터넷을 검색하지 않으므로 빠르고, 서버나 요금이 필요 없다.)
 * 더 많은 레시피가 궁금한 사람을 위해 맨 아래에 레시피 사이트 검색 링크를 함께 둔다.
 *
 * 레시피 하나: { summary, time(분), level, serves, ingredients[{name,amount}], sauce[{name,amount}], steps[], tip }
 */
(function (M) {
  'use strict';

  const { h } = M;
  M.recipes = M.recipes || {};

  let view = null;
  // 창을 닫았다 열어도 체크한 재료와 단계가 남아 있게 (새로 고치면 지워진다)
  const progress = new Map();

  function alive(token) {
    return view && view.token === token;
  }

  function loadRecipe(food) {
    if (M.recipes[food.id]) return Promise.resolve(M.recipes[food.id]);
    return M.loadScript('js/recipes/' + food.cat + '.js').then(() => M.recipes[food.id] || null);
  }

  function timeText(minutes) {
    if (M.i18n.isKo()) {
      if (minutes >= 1440) return Math.round((minutes / 1440) * 10) / 10 + '일';
      if (minutes >= 60) return Math.floor(minutes / 60) + '시간' + (minutes % 60 ? ' ' + (minutes % 60) + '분' : '');
      return minutes + '분';
    }
    if (minutes >= 1440) return Math.round((minutes / 1440) * 10) / 10 + ' d';
    if (minutes >= 60) return Math.floor(minutes / 60) + ' h' + (minutes % 60 ? ' ' + (minutes % 60) + ' min' : '');
    return minutes + ' min';
  }

  function moreLinks(food) {
    const name = M.foodName(food);
    const q = encodeURIComponent(name);
    const q2 = encodeURIComponent(name + (M.i18n.isKo() ? ' 레시피' : ' recipe'));
    const link = (href, text) => h('a', { class: 'link-chip', href, target: '_blank', rel: 'noopener' }, text + ' ↗');
    return h(
      'div',
      { class: 'rc-links' },
      link('https://www.10000recipe.com/recipe/list.html?q=' + q, M.t('만개의레시피')),
      link('https://www.youtube.com/results?search_query=' + q2, M.t('유튜브 영상')),
      link('https://search.naver.com/search.naver?query=' + q2, M.t('네이버 검색')),
    );
  }

  function open(food, body) {
    close();
    view = { food, body, token: Date.now() + Math.random() };
    const token = view.token;
    body.replaceChildren(
      h(
        'div',
        { class: 'flow', role: 'status' },
        h('div', { class: 'cook', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('span', { class: 'cook-pot', text: '🍲' })),
        h('h3', { class: 'flow-title' }, h('span', { class: 'dots', text: M.t('냠이가 레시피 수첩을 펼치는 중') })),
      ),
    );
    Promise.all([loadRecipe(food).catch(() => null), M.wait(1100)]).then(([recipe]) => {
      if (!alive(token)) return;
      if (recipe) render(food, recipe);
      else renderMissing(food);
    });
  }

  function close() {
    view = null;
  }

  function renderMissing(food) {
    view.body.replaceChildren(
      h(
        'div',
        { class: 'flow' },
        M.mascot({ mood: 'sad', size: 120, motion: 'sway' }),
        h('h3', { class: 'flow-title', text: M.t('레시피 수첩을 펼치지 못했어요') }),
        h('p', { class: 'flow-text', text: M.t('인터넷 연결을 확인하고 다시 눌러 주세요. 아래에서 다른 레시피를 바로 찾아볼 수도 있어요.') }),
        h('div', { class: 'flow-actions' }, h('button', { type: 'button', class: 'btn btn-go', onclick: () => view && open(view.food, view.body) }, M.t('다시 시도하기'))),
        moreLinks(food),
      ),
    );
  }

  function render(food, r) {
    const cat = M.catById[food.cat];
    if (!progress.has(food.id)) progress.set(food.id, { have: new Set(), done: new Set() });
    const mark = progress.get(food.id);

    const list = (items, group) =>
      h(
        'ul',
        { class: 'ing-list' },
        items.map((item, index) => {
          const key = group + index;
          const box = h('input', { type: 'checkbox', class: 'sr', checked: mark.have.has(key) });
          box.addEventListener('change', () => (box.checked ? mark.have.add(key) : mark.have.delete(key)));
          return h('li', null, h('label', { class: 'ing', vars: { '--i': String(index) } }, box, h('span', { class: 'ing-name', text: item.name }), h('span', { class: 'ing-amt', text: item.amount })));
        }),
      );

    const bar = h('i');
    const count = h('span');
    const doneBox = h('div', { class: 'rc-done', hidden: true, role: 'status' }, M.t('완성! 맛있게 드세요') + ' ', h('span', { 'aria-hidden': 'true', text: '🎉' }));
    const paintProgress = (celebrate) => {
      const n = mark.done.size;
      count.textContent = M.t('_steps', { n, m: r.steps.length });
      bar.style.width = (n / r.steps.length) * 100 + '%';
      const finished = n === r.steps.length;
      if (finished && doneBox.hidden && celebrate) {
        M.fx.confetti({ x: 0.5, y: 0.55, count: 90 });
        requestAnimationFrame(() => doneBox.scrollIntoView({ block: 'nearest', behavior: M.reducedMotion() ? 'auto' : 'smooth' }));
      }
      doneBox.hidden = !finished;
    };

    const steps = h(
      'ol',
      { class: 'steps' },
      r.steps.map((text, index) => {
        const button = h(
          'button',
          {
            type: 'button',
            class: 'step',
            'aria-pressed': String(mark.done.has(index)),
            vars: { '--i': String(index) },
            onclick: () => {
              const on = !mark.done.has(index);
              if (on) mark.done.add(index);
              else mark.done.delete(index);
              button.setAttribute('aria-pressed', String(on));
              paintProgress(true);
            },
          },
          h('span', { class: 'step-n', 'aria-hidden': 'true', text: String(index + 1) }),
          h('span', { class: 'step-t' }, h('span', { class: 'sr', text: M.t('_sr_step', { n: index + 1 }) }), text),
        );
        return h('li', null, button);
      }),
    );

    const shopping = () => {
      const lines = [M.t('_copy_list_title', { dish: M.foodName(food), n: r.serves })];
      for (const item of r.ingredients) lines.push('- ' + item.name + ' ' + item.amount);
      if (r.sauce.length) {
        lines.push('', M.t('양념'));
        for (const item of r.sauce) lines.push('- ' + item.name + ' ' + item.amount);
      }
      M.copyText(lines.join('\n')).then((ok) => M.toast(ok ? M.t('재료 목록을 복사했어요. 장 볼 때 붙여 넣으세요!') : M.t('복사하지 못했어요.')));
    };

    view.body.replaceChildren(
      h(
        'article',
        { class: 'rc', vars: { '--c1': cat.c1, '--c2': cat.c2 } },
        h(
          'div',
          { class: 'rc-hero' },
          h('span', { class: 'rc-emoji', 'aria-hidden': 'true', text: food.emoji }),
          h(
            'div',
            null,
            h('p', { class: 'rc-summary', text: r.summary }),
            h(
              'ul',
              { class: 'rc-meta' },
              h('li', null, h('span', { 'aria-hidden': 'true', text: '⏱ ' }), h('span', { class: 'sr', text: M.t('_time') }), timeText(r.time)),
              h('li', null, h('span', { 'aria-hidden': 'true', text: '💪 ' }), M.t('_difficulty') + M.t(r.level)),
              h('li', null, h('span', { 'aria-hidden': 'true', text: '🍚 ' }), M.t('_serves', { n: r.serves })),
            ),
          ),
        ),
        h(
          'section',
          { class: 'rc-section' },
          h('h3', { class: 'rc-h' }, h('span', { text: M.t('재료') }), h('small', { text: M.t('챙긴 재료는 눌러서 표시해요') })),
          list(r.ingredients, 'i'),
        ),
        r.sauce.length > 0 && h('section', { class: 'rc-section' }, h('h3', { class: 'rc-h' }, h('span', { text: M.t('양념') })), list(r.sauce, 's')),
        h('div', { class: 'rc-links' }, h('button', { type: 'button', class: 'link-chip', onclick: shopping }, '🛒 ' + M.t('재료 목록 복사'))),
        h(
          'section',
          { class: 'rc-section' },
          h('h3', { class: 'rc-h' }, h('span', { text: M.t('만드는 순서') }), h('small', { text: M.t('끝낸 단계는 눌러서 표시해요') })),
          h('div', { class: 'rc-progress' }, count, h('div', { class: 'rc-bar', 'aria-hidden': 'true' }, bar)),
          steps,
        ),
        doneBox,
        h('div', { class: 'rc-tip' }, h('span', { class: 'rc-tip-ico', 'aria-hidden': 'true', text: '💡' }), h('p', null, h('b', { text: M.t('냠이의 한마디') + ' ' }), r.tip)),
        h('section', { class: 'rc-section' }, h('h3', { class: 'rc-h' }, h('span', { text: M.t('다른 레시피도 궁금하다면') })), moreLinks(food)),
        h('p', { class: 'rc-note', text: M.t('여러 요리법을 미리 살펴보고 집에서 따라 하기 쉽게 정리한 기본 레시피예요. 불 세기와 간은 입맛과 조리 도구에 맞게 조절하세요.') }),
        !M.i18n.isKo() && h('p', { class: 'rc-note', text: M.t('_recipe_lang_note') }),
      ),
    );
    view.body.scrollTop = 0;
    paintProgress(false);
  }

  M.recipe = { open, close };
})((window.MENU = window.MENU || {}));
