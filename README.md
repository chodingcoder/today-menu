# 오늘 메뉴는? (What's for lunch?) 🍽️

**English** · [한국어](README.ko.md)

A tiny, friendly web app for the daily "what should we eat?" problem.
One tap draws one of 113 dishes, then takes you straight to **nearby restaurants** or a **recipe to cook at home**.
The interface is in English by default, with a one-tap switch to Korean. No build step, no backend, no sign-up.

![Screens of the app](docs/preview.png)

## Features

- **Random draw** – a cloche lifts and the app announces "Today's lunch is ○○!!" (in Korean: "오늘 점심 메뉴는 ○○이다!!").
- **Meal and categories** – choose lunch or dinner, and select one or more categories to limit the random draw.
- **English / 한국어** – English by default; the button at the top right switches the whole app to Korean, and the choice is remembered on that device. All 113 dish names and categories are translated; recipe text is Korean for now.
- **Pick directly** – 113 dishes in 12 categories, from salads to fried chicken, with search (Korean initial-consonant search works too).
- **Nearby restaurants** – asks for location permission first, then lists places that serve the dish, nearest first, on a list and a map.
- **Cook it at home** – every dish has a built-in recipe (ingredients, sauce, steps, a tip) that opens instantly; tick off ingredients and steps as you go.
- **Keep choosing or share** – draw again, reopen a recently viewed dish, or share a link to your choice.
- Playful animations everywhere, with `prefers-reduced-motion` respected. Works on phones and desktops.
- Plain HTML, CSS and JavaScript. No dependencies.

## Run locally

```bash
node scripts/serve.mjs
```

```text
오늘 메뉴는? → http://localhost:4173
```

Open <http://localhost:4173>. (Node 18+. Any static file server works.)

The server reads the `PORT` environment variable; the default port is `4173`.

Opening `index.html` directly mostly works too, but browsers only share location on `https` or `localhost`.

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository.
2. **Settings → Pages → Build and deployment**: *Deploy from a branch*, branch `main`, folder `/ (root)`.
3. The site appears at `https://chodingcoder.github.io/today-menu/`.

There is nothing to build, so any static host works the same way.

## Nearby restaurants: Kakao Maps key

The app works without a key: after confirming your location it offers buttons that open Kakao Map, Naver Map or Google Maps **centred on where you are**.

To show the list and map **inside** the site, add a Kakao JavaScript key:

1. Sign in at [Kakao Developers](https://developers.kakao.com) and create an app.
2. In the app, turn **Kakao Map** on.
3. Copy the **JavaScript key** from the app's platform keys.
4. Register your site under **JavaScript SDK domains**, e.g. `https://chodingcoder.github.io` and `http://localhost:4173`.
5. Paste the key into `js/config.js`:

```js
window.MENU_CONFIG = {
  kakaoJsKey: 'your JavaScript key',
  repoUrl: 'https://github.com/chodingcoder/today-menu',
};
```

Notes

- The JavaScript key is meant to be public; it only works on the domains you registered. Never put a REST API key or Admin key here.
- Since 21 July 2026 the free quota applies to the first Kakao Map app of a developer account. See [Kakao's notice](https://devtalk.kakao.com/t/api-notice-on-new-kakao-map-api-features-and-free-quota-policy/150222) and the [Kakao Maps Web API guide](https://apis.map.kakao.com/web/guide/).
- If the key is wrong, the domain is not registered or the quota runs out, the app falls back to the map buttons.

Append `?demo` to the URL to see the list-and-map screen with made-up places (clearly labelled as demo data).

## Editing dishes and recipes

- Dishes: `js/foods.js`
- English dish names, category names and result messages: `js/foods.en.js`
- Interface translations: `js/i18n.js`
- Recipes: `js/recipes/<category>.js` (one file per category, loaded on demand)

Then run the checker. It reports missing recipes, over-long text and invalid values.

```bash
node scripts/check-data.mjs
```

```text
이상 없음: 메뉴 113개, 카테고리 12개, 레시피 113개
```

Recipes are baseline home recipes written for this project after comparing common methods. Adjust heat and seasoning to taste. The recipe text itself is Korean for now, even when the interface is English — only the labels around it are translated.

## Privacy

- Location is used in the browser only at the moment you search. There is no server, so nothing is stored. (With a Kakao key, coordinates are sent to the Kakao Maps API to run the search.)
- Meal choice, selected categories and recently viewed dishes are kept in this browser's local storage.

## URL options for testing

| Option | Meaning |
| --- | --- |
| `?demo` | list-and-map screen with made-up places |
| `?geo=37.5665,126.9780` | use these coordinates instead of the real location |
| `?fast` | skip most animation (for automated checks) |

## License

[MIT](LICENSE). Fonts are Jua and Noto Sans KR from Google Fonts (OFL); food pictures are your device's emoji. Place data is provided by Kakao; this project is not affiliated with Kakao.
