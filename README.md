# CuteMI AI Chat

A pastel AI chat demo for iPhone: home, conversation, and a sidebar. The first version talks to a **local mock**, not a live model. Images in chat are bundled sample assets (cat bed / poster).

粉紫渐变的 AI 对话演示：首页、对话页、侧栏。当前版本走 **Mock 接口**，不接真实大模型，也不需要 API Key。

![Expo](https://img.shields.io/badge/Expo-SDK%2057-000)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6)
![React Native](https://img.shields.io/badge/React%20Native-0.86-61DAFB)

## Features

- Home: glass menu button, robot mark, bilingual headline, nested composer (white rim + pastel gradient)
- Chat: send from home → bubble enter animation → wait pulse → streamed reply text → progressive image reveal
- Poster mock: “Love in Leisure – Cat Homes”
- Sidebar: new chat / history / settings placeholders, language toggle (中文 / English)
- Layout scales from a 390-wide baseline

## Stack

| Layer | Choice |
| --- | --- |
| Runtime | Expo SDK 57, TypeScript |
| Routing | Expo Router |
| Style | NativeWind 4 + Tailwind CSS 3 |
| Motion | GSAP + `@gsap/react` |
| HTTP | Axios with an in-app mock adapter |

No backend, no auth, no payment. `src/lib/api.ts` intercepts requests to `https://mock.myagent.app` and never leaves the device.

## Requirements

- Node.js 20+
- npm
- For iOS look: Xcode + Simulator (`npm run ios`)
- Web preview: any modern browser (`npm run web`)

## Setup

```bash
git clone https://github.com/CuteMi07/CuteMI-AIChat.git
cd CuteMI-AIChat
npm install
```

Start Metro:

```bash
npx expo start
```

Then press `i` for iOS Simulator, `w` for web, or `a` for Android.

Useful scripts:

```bash
npm run web    # web
npm run ios    # iOS simulator
npm run android
```

On a phone on the same Wi-Fi, open the LAN URL Expo prints (for web, typically `http://<your-lan-ip>:<port>`).

## Try it

1. On Home, type **帮我生成猫咪睡觉的图片** (or the English equivalent) and tap ✓.
2. Chat opens, your bubble eases in, then a wait animation, then streamed copy, then the sleeping-cat image.
3. Send **帮我做成一张海报** to get the Cat Homes poster mock.
4. Back returns to Home. Menu is the glass button top-left.

## Project layout

```
src/app/           # routes: index, chat, menu
src/components/    # bubbles, composer, GSAP wait / stream
src/lib/           # mock API, i18n, layout, fonts
assets/images/     # mock photos (no secrets)
docs/prd.md        # product notes
```

## Security

This repo is safe to publish as a demo:

- No `.env`, API keys, tokens, or certificates
- Chat replies are mocked in `src/lib/api.ts`
- Do not add real model keys to the client. If you later connect an API, keep secrets on a server and use `.env` locally (already gitignored)

Avatar and cat photos in `assets/` / `src/assets/` are **demo art** for the UI, not production identity data.

## License

Demo code in this repository is intended for the CuteMI project. The Expo starter files remain under the [MIT License](./LICENSE) from Expo.
