# MarketRoom web demo

This is the MarketRoom Expo / React Native app (from the dissertation repo's `frontend/`), compiled for the web and served by the portfolio as static files at `/demos/marketroom/`.

On web the app runs in **mock mode**. Every API call is answered in the browser by `mock/server.ts`, an axios adapter that implements every endpoint the app calls, with the same request and response shapes as the Spring Boot controllers and DTOs. The demo never calls the backend, Polygon, MarketAux, OpenAI or S3. The only outside requests are placeholder article images from picsum.photos.

## Rebuild

```sh
cd demos/marketroom
npm ci                       # first time only
npx expo export -p web --output-dir ../../public/demos/marketroom
```

Commit the regenerated `public/demos/marketroom/` along with any source changes. Old hashed bundles are removed because the export clears the output directory.

To run it locally with hot reload, use `npx expo start --web` and open the URL it prints under `/demos/marketroom`.

## What's different from the original app

| File | Change |
| --- | --- |
| `api.tsx` | Uses `mockAdapter` when `MOCK_MODE` is on (the default on web; set `EXPO_PUBLIC_MOCK=0` to turn it off). The backend URL comes from `EXPO_PUBLIC_API_BASE` instead of being hard-coded. `expo-secure-store` falls back to AsyncStorage (localStorage) on web. Profile-picture "uploads" are stored as data URLs. |
| `mock/server.ts` | The mock API: an in-memory database mirrored to `sessionStorage`, plus the route handlers. |
| `mock/seed.ts` | Fictional users, posts, comments, holdings, folders and news. The outlets are invented, and article links point to example.com. |
| `mock/prices.ts` | Deterministic price history for each ticker (daily closes, 5-minute bars for 1D/1W), scaled to a realistic level. |
| `mock/webPolyfills.ts` | `Alert.alert` does nothing in react-native-web, so it is mapped to `window.alert` / `window.confirm`. |
| `web/WebDateInput.tsx` | `<input type="date">` stands in for the native date picker on the New Transaction screen. |
| `public/index.html` | The page template. A small script turns `/demos/marketroom/index.html?p=/route` into a clean route before the router starts. A second script sets the `dark` class early (see `theme/colorScheme.ts`). A third shows the app in a 393×852 phone frame on wide screens: a top-level visit wider than 500px doesn't boot the app, but writes a phone-shaped frame holding an iframe of the same URL with `?framed=1`. (The app sizes itself from the window, via `Dimensions` and `w-screen`/`h-screen`, so it needs a phone-sized window, not just a smaller `#root`.) Inside an iframe or on a phone it runs full-size. |
| `app/navBar.tsx` | On web the tab bar is pinned to the bottom of the screen (`absolute bottom-0`); the native `top-full` placement put it just below the visible area in a browser. A spacer the bar's height sits in the screen's layout, so scroll views end at the top of the bar instead of running under it (otherwise the feed showed through along the bar's bottom edge in the scaled phone frame). |
| `app.json` | `experiments.baseUrl` is `/demos/marketroom`, and `web.output` is `single` (one SPA page). |
| `app/index.tsx` | Shows a "Demo mode" hint on the landing screen. |
| `theme/colorScheme.ts`, `theme/colors.ts` | Light / dark mode. NativeWind runs with `darkMode: "class"`; the preference (System, Light or Dark, set in Settings, default System) is resolved here. On web "System" follows `prefers-color-scheme` (inside the portfolio's iframe that is the visitor's browser setting) and keeps the `dark` class on `<html>` in sync; on native it goes through `Appearance`. Every component reads the scheme from NativeWind's `useColorScheme()` (never React Native's), and `colors.ts` holds the matching hex values for icons and charts. `public/index.html` sets the class before the bundle loads, using the same storage key. |
| `theme/interop.ts` | Registers `Animated.View` / `Animated.Text` with NativeWind. Without it their `className` was dropped, so the offset buttons and segmented tabs lost their fill and padding. |
| `components/FloatingSlot.tsx` | Puts the floating buttons (create post, Add Assets, Start Discussion) bottom-right, above the tab bar on web, and gives scroll views the bottom padding to scroll their last item clear of them. On web that padding leaves out the tab bar, since the bar's spacer already ends scroll views above it. Native placement and padding are unchanged. |

Login and signup accept any input. Login signs into the demo account, or into a seeded user if the email matches one. Anything you write (posts, comments, likes, transactions, allocations, saved articles and folders, follows, privacy settings) is kept until the tab is closed.

## Hosting note

Next.js serves files in `public/` only at their exact path. It does not map `/demos/marketroom/` to its `index.html`, and it has no SPA fallback. So:

- the entry link is `/demos/marketroom/index.html`
- navigating inside the app works, but **reloading on a deep link** such as `/demos/marketroom/home/home` returns the site's 404 page

To fix both, add this rewrite to the portfolio's `next.config.mjs`:

```js
async rewrites() {
  return [
    { source: "/demos/marketroom", destination: "/demos/marketroom/index.html" },
    { source: "/demos/marketroom/:path((?!_expo/|assets/|.*\\.\\w+$).*)", destination: "/demos/marketroom/index.html" },
  ];
},
```
