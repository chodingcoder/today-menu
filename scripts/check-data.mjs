#!/usr/bin/env node
// 메뉴와 레시피 자료를 검사합니다.
//
//   node scripts/check-data.mjs                 전체 검사 (js/foods.js + js/recipes/*.js)
//   node scripts/check-data.mjs 파일.json ...   레시피 JSON 파일만 검사 (작업 중인 초안용)
//
// 문제가 있으면 목록을 찍고 종료 코드 1로 끝납니다.

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const LEVELS = ['쉬움', '보통', '도전'];

function loadBrowserScripts(files) {
  const context = vm.createContext({});
  context.window = context;
  for (const file of files) vm.runInContext(readFileSync(file, 'utf8'), context, { filename: file });
  return context.MENU;
}

function isText(value, max) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max;
}

/** @returns {string[]} 문제 목록 */
export function checkRecipe(id, r) {
  const errors = [];
  const bad = (message) => errors.push(`${id}: ${message}`);
  if (!r || typeof r !== 'object') return [`${id}: 레시피가 객체가 아닙니다`];

  const allowed = ['summary', 'time', 'level', 'serves', 'ingredients', 'sauce', 'steps', 'tip'];
  for (const key of Object.keys(r)) if (!allowed.includes(key)) bad(`모르는 항목 "${key}"`);

  if (!isText(r.summary, 45)) bad('summary 는 1~45자 글이어야 합니다');
  if (!Number.isInteger(r.time) || r.time < 3 || r.time > 4320) bad('time 은 3~4320 사이 정수(분)여야 합니다. 숙성 시간도 넣습니다');
  if (!LEVELS.includes(r.level)) bad(`level 은 ${LEVELS.join(' / ')} 중 하나여야 합니다`);
  if (!Number.isInteger(r.serves) || r.serves < 1 || r.serves > 6) bad('serves 는 1~6 사이 정수여야 합니다');

  for (const [key, min, max] of [['ingredients', 3, 14], ['sauce', 0, 12]]) {
    const list = r[key];
    if (!Array.isArray(list) || list.length < min || list.length > max) {
      bad(`${key} 는 ${min}~${max}개짜리 목록이어야 합니다`);
      continue;
    }
    list.forEach((item, i) => {
      if (!item || !isText(item.name, 24)) bad(`${key}[${i}].name 은 1~24자 글이어야 합니다`);
      if (!item || !isText(item.amount, 24)) bad(`${key}[${i}].amount 는 1~24자 글이어야 합니다`);
      if (item && Object.keys(item).some((k) => k !== 'name' && k !== 'amount')) bad(`${key}[${i}] 에 name, amount 말고 다른 항목이 있습니다`);
    });
  }

  if (!Array.isArray(r.steps) || r.steps.length < 3 || r.steps.length > 8) {
    bad('steps 는 3~8개짜리 목록이어야 합니다');
  } else {
    r.steps.forEach((step, i) => {
      if (!isText(step, 120)) bad(`steps[${i}] 는 1~120자 글이어야 합니다`);
      else if (/^\s*\d+[.)]/.test(step)) bad(`steps[${i}] 앞의 번호를 지우세요 (화면이 번호를 붙입니다)`);
    });
  }
  if (!isText(r.tip, 80)) bad('tip 은 1~80자 글이어야 합니다');
  return errors;
}

function main() {
  const args = process.argv.slice(2);
  const menu = loadBrowserScripts([join(root, 'js', 'foods.js')]);
  const errors = [];
  const foodIds = new Set();
  const catIds = new Set(menu.categories.map((c) => c.id));

  for (const food of menu.foods) {
    if (!/^[a-z][a-z0-9-]*$/.test(food.id)) errors.push(`foods: id "${food.id}" 는 영문 소문자, 숫자, - 만 쓸 수 있습니다`);
    if (foodIds.has(food.id)) errors.push(`foods: id "${food.id}" 가 두 번 나옵니다`);
    foodIds.add(food.id);
    if (!catIds.has(food.cat)) errors.push(`foods: ${food.id} 의 카테고리 "${food.cat}" 가 없습니다`);
    for (const key of ['name', 'emoji', 'line']) if (!isText(food[key], 40)) errors.push(`foods: ${food.id} 의 ${key} 가 비었거나 너무 깁니다`);
  }

  if (args.length) {
    // 초안 JSON 검사
    let count = 0;
    for (const file of args) {
      let data;
      try {
        data = JSON.parse(readFileSync(file, 'utf8'));
      } catch (error) {
        errors.push(`${basename(file)}: JSON 으로 읽을 수 없습니다 (${error.message})`);
        continue;
      }
      for (const [id, recipe] of Object.entries(data)) {
        count += 1;
        if (!foodIds.has(id)) errors.push(`${basename(file)}: "${id}" 는 메뉴 목록에 없는 id 입니다`);
        errors.push(...checkRecipe(id, recipe));
      }
    }
    report(errors, `레시피 초안 ${count}개`);
    return;
  }

  // 전체 검사
  const recipeDir = join(root, 'js', 'recipes');
  const recipeFiles = existsSync(recipeDir) ? readdirSync(recipeDir).filter((f) => f.endsWith('.js')) : [];
  const full = loadBrowserScripts([join(root, 'js', 'foods.js'), ...recipeFiles.map((f) => join(recipeDir, f))]);
  const recipes = full.recipes || {};
  for (const food of full.foods) {
    if (!recipes[food.id]) errors.push(`${food.id} (${food.name}): 레시피가 없습니다`);
    else errors.push(...checkRecipe(food.id, recipes[food.id]));
  }
  for (const id of Object.keys(recipes)) if (!foodIds.has(id)) errors.push(`레시피 "${id}" 에 맞는 메뉴가 없습니다`);
  for (const cat of full.categories) {
    if (!recipeFiles.includes(`${cat.id}.js`)) errors.push(`js/recipes/${cat.id}.js 파일이 없습니다`);
  }
  report(errors, `메뉴 ${full.foods.length}개, 카테고리 ${full.categories.length}개, 레시피 ${Object.keys(recipes).length}개`);
}

function report(errors, what) {
  if (errors.length) {
    console.error(`문제 ${errors.length}건 (${what})`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exitCode = 1;
  } else {
    console.log(`이상 없음: ${what}`);
  }
}

main();
