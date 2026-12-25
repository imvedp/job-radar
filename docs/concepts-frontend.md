# Frontend concepts — in simple language

Each concept: what it is, a real-life example, and free links. Generated from `concepts.js` on 2026-12-25.

## Browser & rendering

> Understanding the browser explains most performance bugs.

### What happens when you type a URL

DNS finds the server IP → TCP + TLS connection → HTTP request → HTML response → browser parses and renders.

**Example:** Classic opening question. Mention DNS cache, CDN, HTTP/2, then HTML → DOM, CSS → CSSOM, render tree, layout, paint, composite.

- [MDN: how browsers work](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work)

### Critical rendering path

The steps the browser takes to show the first pixels: DOM + CSSOM → render tree → layout → paint.

**Example:** A big CSS file in `<head>` blocks rendering; a sync `<script>` blocks parsing. Use `defer`, inline critical CSS, and lazy-load the rest.

- [MDN: critical rendering path](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Critical_rendering_path)

### Reflow vs repaint

Reflow (layout) = recalculating sizes and positions — expensive. Repaint = only changing colours.

**Example:** Reading `offsetHeight` then setting `style.height` in a loop forces many reflows ("layout thrashing"). Batch reads, then writes; animate `transform`/`opacity` instead of `top/left`.

- [web.dev: avoid large, complex layouts](https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing)

### Event loop

JavaScript runs one thing at a time. Async callbacks wait in queues; the event loop runs them when the call stack is empty. Microtasks (promises) run before macrotasks (setTimeout).

**Example:** `setTimeout(()=>log(1),0); Promise.resolve().then(()=>log(2)); log(3)` prints 3, 2, 1. A 2-second loop freezes clicks because the loop is busy.

- [javascript.info: event loop](https://javascript.info/event-loop)
- [MDN: event loop](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model)

### Event delegation & bubbling

Events bubble up from the clicked element to its parents. Put ONE listener on a parent instead of 1000 on children.

**Example:** A list of 1000 rows: `ul.addEventListener("click", e => e.target.closest("li"))` instead of 1000 listeners. Works for rows added later too.

- [javascript.info: event delegation](https://javascript.info/event-delegation)

### Storage: cookies, localStorage, sessionStorage, IndexedDB

Cookies are sent with every request (small). localStorage is ~5 MB, string-only, stays. sessionStorage is per tab. IndexedDB stores large structured data.

**Example:** Auth token → httpOnly cookie (JS can't steal it). Theme setting → localStorage. Offline orders → IndexedDB.

- [MDN: Web Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API)
- [MDN: IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)

### CORS

The browser blocks a page from reading responses from another origin unless that server allows it with headers.

**Example:** `app.com` calls `api.other.com` → browser sends a preflight `OPTIONS`; the server must reply `Access-Control-Allow-Origin: https://app.com`. CORS is fixed on the server, not the frontend.

- [MDN: CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)

### Service workers & PWA

A script that sits between your app and the network: offline cache, background sync, push notifications. PWA = installable web app.

**Example:** Field app opens without internet and shows cached data; queued actions sync when network returns. Can be packaged for Play Store as a TWA.

- [web.dev: learn PWA](https://web.dev/learn/pwa/)

## JavaScript & TypeScript core

> Senior interviews still test fundamentals deeply.

### Closures

A function remembers the variables from where it was created, even after that outer function has finished.

**Example:** `function counter(){ let n=0; return () => ++n }` — each counter keeps its own private `n`. Used in debounce, memoize, module patterns. Bug: stale values in React hooks.

- [javascript.info: closures](https://javascript.info/closure)

### this, call/apply/bind

`this` depends on HOW a function is called, not where it is written. Arrow functions take `this` from outside.

**Example:** `const f = obj.method; f()` loses `this`. Fix with `obj.method.bind(obj)` or an arrow function.

- [javascript.info: object methods, this](https://javascript.info/object-methods)

### Promises & async/await

A promise is a value that arrives later. async/await lets you write async code that reads top-to-bottom.

**Example:** `const [user, orders] = await Promise.all([getUser(), getOrders()])` runs both in parallel. `Promise.allSettled` when some may fail. Always handle errors with try/catch.

- [javascript.info: promises & async](https://javascript.info/async)

### Debounce vs throttle

Debounce: wait until the user stops (e.g. 300 ms) then run once. Throttle: run at most once every N ms.

**Example:** Search box → debounce so you call the API after typing stops, not on every key. Scroll/resize handler → throttle to once per 100 ms.

- [GfG: debounce vs throttle](https://www.google.com/search?q=geeksforgeeks%20debouncing%20and%20throttling%20javascript)

### Prototypes & classes

JS objects inherit from other objects through the prototype chain; `class` is nicer syntax on top.

**Example:** `[].map` works because arrays inherit from `Array.prototype`. Interview: implement `Array.prototype.myMap`.

- [javascript.info: prototypes](https://javascript.info/prototypes)

### Shallow vs deep copy, immutability

Shallow copy copies only the top level; nested objects are still shared.

**Example:** `const b = {...a}; b.address.city = "Pune"` also changes `a`. In React state, always create new objects: `{...a, address: {...a.address, city: "Pune"}}`, or use `structuredClone`.

- [MDN: structuredClone](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone)

### Memory leaks

Memory that is no longer needed but still referenced, so it is never freed.

**Example:** Forgetting to remove an event listener or clear an interval when a component unmounts; a growing global cache. Find with Chrome DevTools → Memory → heap snapshots.

- [Chrome DevTools: fix memory problems](https://developer.chrome.com/docs/devtools/memory-problems)

### TypeScript generics & utility types

Generics let one function/type work with many types safely. Utility types reshape types.

**Example:** `function first<T>(arr: T[]): T` keeps the type. `Partial<User>` for update forms, `Pick<User,"id"|"name">` for list rows, `Record<string, number>` for maps.

- [TypeScript handbook: generics](https://www.typescriptlang.org/docs/handbook/2/generics.html)
- [TS: utility types](https://www.typescriptlang.org/docs/handbook/utility-types.html)

### Discriminated unions & type narrowing

A union of types with a common "kind" field, so TypeScript knows exactly which one you have.

**Example:** `type State = {status:"loading"} | {status:"error", msg:string} | {status:"ok", data:User}` — inside `if (s.status==="ok")` TS knows `s.data` exists. No impossible states.

- [TS handbook: narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)

## React & Next.js

> Your core strength — go deep enough to explain the "why".

### Virtual DOM & reconciliation

React keeps a lightweight copy of the UI, compares old vs new on each render (diffing) and changes only what is different in the real DOM.

**Example:** Changing one item's text in a 1000-row list updates one DOM node. That is why `key` matters: with index as key, inserting at the top confuses React and can mix up input values.

- [react.dev: preserving and resetting state](https://react.dev/learn/preserving-and-resetting-state)

### When does a component re-render?

When its state changes, its parent re-renders, or a context it uses changes. Props changing alone is not the trigger — the parent rendering is.

**Example:** Typing in a parent search box re-renders all 200 child cards. Fix: move state down, split components, `React.memo` children, or pass stable props.

- [react.dev: render and commit](https://react.dev/learn/render-and-commit)

### useEffect correctly

Effects sync your component with something outside React (API, subscription, timer). Many effects are not needed at all.

**Example:** Fetch on `id` change with a cleanup to ignore stale responses; clear intervals on unmount. Don't use an effect to compute a value you can derive during render.

- [react.dev: you might not need an effect](https://react.dev/learn/you-might-not-need-an-effect)

### useMemo, useCallback, React.memo

Caching tools to skip expensive work or keep references stable between renders.

**Example:** Filtering 10,000 rows on every keystroke → `useMemo`. Passing `onPress` to a memoized list row → `useCallback` so the row doesn't re-render. Measure first; the React Compiler can do this automatically.

- [react.dev: useMemo](https://react.dev/reference/react/useMemo)
- [react.dev: React Compiler](https://react.dev/learn/react-compiler)

### State management choices

Local state → lifted state → context → a store (Redux Toolkit, Zustand). Server data belongs in a server-cache library.

**Example:** Theme → context. Cart across screens → Zustand/Redux. API lists with caching, refetch and loading states → TanStack Query / RTK Query, not hand-written Redux.

- [Redux Toolkit](https://redux-toolkit.js.org/)
- [TanStack Query](https://tanstack.com/query/latest)

### Controlled vs uncontrolled inputs

Controlled: React state holds the value. Uncontrolled: the DOM holds it and you read it when needed.

**Example:** Live validation of a PAN number → controlled. A big 40-field form → react-hook-form (mostly uncontrolled) to avoid re-rendering on every key.

- [react.dev: sharing state & controlled components](https://react.dev/learn/sharing-state-between-components)

### SSR, SSG, ISR, CSR

CSR: browser builds the page. SSR: server builds HTML per request. SSG: built once at deploy. ISR: static, but refreshed every N seconds.

**Example:** Blog → SSG. Product page with price changes → ISR (revalidate 60 s). Logged-in dashboard → CSR or SSR. Better SEO and first paint with SSR/SSG.

- [Next.js docs](https://nextjs.org/docs)

### React Server Components

Components that run only on the server: they can read the DB directly and send zero JS for themselves to the browser.

**Example:** Next.js App Router: a product page is a server component that queries the DB; only the "Add to cart" button is a `"use client"` component.

- [react.dev: server components](https://react.dev/reference/rsc/server-components)
- [Next.js: server & client components](https://nextjs.org/docs/app/getting-started/server-and-client-components)

### Hydration

After SSR HTML arrives, React attaches event handlers to it so it becomes interactive.

**Example:** Hydration mismatch error: server rendered "10:00" but the browser renders "10:01" (time, `Math.random`, `window`). Render such values only on the client.

- [react.dev: hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot)

### Error boundaries & Suspense

Error boundary: catches render errors in a subtree and shows a fallback. Suspense: shows a fallback while something loads.

**Example:** A broken chart widget shows "Couldn't load chart" instead of a white screen for the whole dashboard.

- [react.dev: Suspense](https://react.dev/reference/react/Suspense)

## Web performance

> Measurable impact = strong resume bullets.

### Core Web Vitals (LCP, INP, CLS)

LCP: how fast the main content shows (< 2.5 s). INP: how fast the page responds to taps (< 200 ms). CLS: how much things jump around (< 0.1).

**Example:** Hero image loads late → bad LCP (preload it). Heavy click handler → bad INP (break up work). Ad pushes text down → bad CLS (reserve space with width/height).

- [web.dev: Web Vitals](https://web.dev/articles/vitals)

### Code splitting & lazy loading

Ship only the JS needed for the current screen; load the rest on demand.

**Example:** `const Reports = lazy(() => import("./Reports"))` — the 400 KB charts library loads only when the user opens Reports.

- [react.dev: lazy](https://react.dev/reference/react/lazy)

### List virtualization

Render only the rows visible on screen, not all of them.

**Example:** 10,000 hospital rows: render ~20 at a time with react-window / FlashList; scrolling stays smooth and memory low.

- [web.dev: virtualize long lists](https://web.dev/articles/virtualize-long-lists-react-window)

### Image optimisation

Right format (WebP/AVIF), right size, lazy loading below the fold.

**Example:** `<img loading="lazy" width="400" height="300" srcset=...>`; Next.js `<Image>` does it automatically. A 4 MB photo resized to 80 KB.

- [web.dev: learn images](https://web.dev/learn/images/)

### Bundle size & tree shaking

The build removes unused code (tree shaking) — if you import in a way that allows it.

**Example:** `import debounce from "lodash/debounce"` instead of the whole lodash. Check with a bundle analyzer; replace moment.js with date-fns/dayjs.

- [MDN: tree shaking](https://developer.mozilla.org/en-US/docs/Glossary/Tree_shaking)

### Web Workers

Run heavy JavaScript on a background thread so the UI stays responsive.

**Example:** Parsing a 50 MB Excel file in a worker; the page keeps scrolling while it works.

- [MDN: Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers)

## Frontend security

> Frontend leaks are real incidents — interviewers check you know them.

### XSS (Cross-Site Scripting)

Attacker gets their JavaScript to run on your page, usually via unescaped user input.

**Example:** A comment `<img src=x onerror="steal(document.cookie)">` rendered with `innerHTML` / `dangerouslySetInnerHTML`. React escapes text by default; sanitise HTML with DOMPurify; add a CSP.

- [OWASP: XSS prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)

### CSRF

A malicious site makes your logged-in browser send a request to another site using your cookies.

**Example:** evil.com auto-submits a form to `bank.com/transfer`. Fix: `SameSite` cookies, CSRF tokens, and never change data with GET.

- [OWASP: CSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)

### Content Security Policy (CSP)

A header that tells the browser which scripts, styles and hosts are allowed.

**Example:** `Content-Security-Policy: script-src 'self'` — even if XSS slips in, injected inline scripts won't run.

- [MDN: CSP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP)

### Token storage in web & mobile

Where you keep auth tokens decides what an attacker can steal.

**Example:** Web: httpOnly + Secure + SameSite cookie beats localStorage. React Native: Keychain / Keystore (react-native-keychain / encrypted storage), never AsyncStorage for tokens.

- [OWASP MASVS (mobile)](https://mas.owasp.org/MASVS/)

### Never trust the client

Anything in the browser or app can be changed by the user.

**Example:** Hiding the "Approve" button for MRs is UX only — the API must also reject the approve call for that role. Same for prices and discounts.

- [OWASP: access control](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)

## Accessibility, CSS & UX

> Polish that separates senior frontend engineers.

### Accessibility (a11y) basics

Make the app usable with keyboard, screen readers and low vision.

**Example:** Use `<button>` not a clickable `<div>`; every input has a label; colour contrast 4.5:1; visible focus outline. In RN: `accessibilityLabel`, `accessibilityRole`.

- [web.dev: learn accessibility](https://web.dev/learn/accessibility/)
- [MDN: ARIA](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA)

### Semantic HTML

Use tags for their meaning: header, nav, main, button, table.

**Example:** Screen readers announce "navigation, 5 links"; search engines understand the page; you get keyboard support for free.

- [MDN: semantics](https://developer.mozilla.org/en-US/docs/Glossary/Semantics)

### Flexbox vs Grid

Flexbox = one direction (row or column). Grid = rows AND columns together.

**Example:** Toolbar of buttons → flexbox. Dashboard of cards in a 3-column layout that wraps to 1 column on mobile → grid with `repeat(auto-fill, minmax(260px, 1fr))`.

- [CSS-Tricks: Flexbox guide](https://css-tricks.com/snippets/css/a-guide-to-flexbox/)
- [CSS-Tricks: Grid guide](https://css-tricks.com/snippets/css/complete-guide-grid/)

### Responsive design

One layout that adapts to phone, tablet and desktop.

**Example:** Mobile-first CSS, media queries / container queries, relative units (rem, %), touch targets ≥ 44 px. Test on a real Android tablet too.

- [web.dev: learn responsive design](https://web.dev/learn/design/)

### Design systems

Shared, reusable components and tokens (colours, spacing, fonts) so every screen looks consistent.

**Example:** One `<Button variant="primary">` used everywhere; change the brand colour token once and the whole app updates. Document it in Storybook.

- [Storybook docs](https://storybook.js.org/docs)

### Loading, empty and error states

Every data screen has more than the happy path.

**Example:** Skeleton while loading, "No hospitals yet — add one" when empty, "Couldn't load. Retry" on error, and offline banner. Interviewers love when you mention these.

- [NN/g: empty states](https://www.nngroup.com/articles/empty-state-interface-design/)

## React Native & mobile

> Your differentiator — few candidates know mobile internals.

### New Architecture: JSI, Fabric, TurboModules

The old bridge sent JSON messages between JS and native (async, slow). JSI lets JS call native code directly; Fabric is the new renderer; TurboModules load native modules lazily.

**Example:** A camera or Bluetooth module calls native synchronously via JSI — no bridge traffic jam, faster startup.

- [React Native: new architecture](https://reactnative.dev/architecture/landing-page)

### Hermes engine

A JS engine built for React Native: precompiles JS to bytecode for faster startup and lower memory.

**Example:** App cold start on a budget Android phone drops noticeably after enabling Hermes (default in new RN versions).

- [React Native: Hermes](https://reactnative.dev/docs/hermes)

### RN performance

Keep the JS thread free; avoid re-rendering big lists; move animations to the UI thread.

**Example:** FlatList with `keyExtractor`, `getItemLayout`, memoized rows, or FlashList. Reanimated for 60 fps animations. Profile with Flipper / React DevTools / Perf Monitor.

- [React Native: performance overview](https://reactnative.dev/docs/performance)

### Offline-first & sync

The app works without network: reads from a local DB, queues writes, syncs later and resolves conflicts.

**Example:** Field rep logs visits in a no-network area; data saved in Realm/SQLite/WatermelonDB; synced when online with retry and "last write wins" or server rules.

- [GfG: offline first apps](https://www.google.com/search?q=geeksforgeeks%20offline%20first%20mobile%20app%20architecture)

### Deep linking & navigation

Open a specific screen from a URL or notification.

**Example:** `myapp://order/512` or an https App Link opens the order screen directly. React Navigation linking config maps paths to screens.

- [React Navigation: deep linking](https://reactnavigation.org/docs/deep-linking/)

### OTA updates & releases

Ship JS fixes without a store release, and manage versionCode / signing for store builds.

**Example:** Expo Updates / CodePush-style OTA for a JS bug fix; native changes still need a Play Store build with a higher versionCode.

- [Expo: EAS Update](https://docs.expo.dev/eas-update/introduction/)

## Frontend system design

> Senior React / React Native rounds ask this instead of (or as well as) backend design.

### How to answer a frontend system design question

Use RADIO: Requirements, Architecture (components), Data model, Interface (APIs), Optimisations.

**Example:** "Design a news feed": requirements (infinite scroll, likes, offline?), components (Feed, Post, Composer), data (normalised store), API (cursor pagination), optimisations (virtualisation, image lazy-load, optimistic likes).

- [GreatFrontEnd: front end system design guide](https://www.greatfrontend.com/front-end-system-design-playbook)
- [Frontend Interview Handbook](https://www.frontendinterviewhandbook.com/front-end-system-design)

### Design: autocomplete / typeahead component

A search box that suggests results while typing.

**Example:** Debounce input (300 ms), cancel stale requests (AbortController), cache results per query, keyboard navigation (↑ ↓ Enter Esc), highlight matches, ARIA combobox roles, and handle empty / error states.

- [GfG: autocomplete design](https://www.google.com/search?q=geeksforgeeks%20design%20autocomplete%20component%20frontend)

### Design: infinite scrolling feed

Load more items as the user scrolls, smoothly.

**Example:** IntersectionObserver on a sentinel row, cursor pagination, list virtualisation, skeleton loaders, keep scroll position on back navigation, and prefetch the next page.

- [MDN: Intersection Observer](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API)

### Design: offline-first mobile app

The app keeps working with no network and syncs later — your Superman experience.

**Example:** Local DB (Realm/SQLite) is the source of truth for the UI; writes go into an outbox queue; a sync engine retries with backoff, resolves conflicts (server wins / last write wins / merge), and shows sync status.

- [web.dev: offline cookbook](https://web.dev/articles/offline-cookbook)

### Design: real-time dashboard

Charts and numbers that update live.

**Example:** WebSocket or SSE for updates, throttle re-renders (batch every 1 s), normalise data, memoised chart components, pause updates on hidden tabs, and a fallback to polling.

- [MDN: Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)

### Design: design system / component library

Reusable components shared by many teams.

**Example:** Tokens (colour, spacing, type) → primitives (Button, Input) → patterns; theming, accessibility built in, Storybook docs, semantic versioning, and visual regression tests.

- [Storybook docs](https://storybook.js.org/docs)

### Micro-frontends

Splitting one big web app into separately built and deployed pieces owned by different teams.

**Example:** Checkout team ships its part without waiting for the catalogue team. Module Federation or iframes; costs: duplicated libraries, shared state and consistent design are harder.

- [Martin Fowler: micro frontends](https://martinfowler.com/articles/micro-frontends.html)

### Client-side caching & data fetching

Avoid refetching the same data and keep screens fast.

**Example:** TanStack Query: cache by key, stale-while-revalidate, background refetch, optimistic updates with rollback, and invalidate the "orders" list after creating an order.

- [TanStack Query: overview](https://tanstack.com/query/latest/docs/framework/react/overview)

## Testing & tooling

> Quality and delivery speed — expected from senior engineers.

### Testing pyramid

Many fast unit tests, fewer integration tests, a few end-to-end tests.

**Example:** Unit: a price formatter. Integration: a form with its API mocked. E2E: Playwright logs in and places an order on a real build.

- [Martin Fowler: practical test pyramid](https://martinfowler.com/articles/practical-test-pyramid.html)

### React Testing Library

Test components the way users use them — by visible text and roles, not internals.

**Example:** `getByRole("button", {name: /submit/i})` then `userEvent.click`, assert the success message appears.

- [Testing Library docs](https://testing-library.com/docs/)

### End-to-end tests with Playwright

A real browser clicks through your app automatically.

**Example:** Nightly run: login → create order → check it appears in the list; screenshots on failure. Also great for AI-assisted UI checks.

- [Playwright docs](https://playwright.dev/docs/intro)

### Bundlers: Vite, webpack, Metro

Tools that turn many source files into optimised bundles; dev servers with hot reload.

**Example:** Vite for web (fast dev server using native ES modules), Metro for React Native, webpack in older projects.

- [Vite guide](https://vite.dev/guide/)

### CI/CD for frontend

Every push runs lint, type-check, tests and build automatically; merges deploy automatically.

**Example:** GitHub Actions / Azure Pipelines: PR blocked if tests fail; main branch deploys web to staging and builds the APK.

- [GitHub Actions docs](https://docs.github.com/en/actions)

---

[← All skills](README.md)
