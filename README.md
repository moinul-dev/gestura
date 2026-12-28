# Gestura — AI Air Scrolling ✋

**Live: https://gestura.moinulstudio.xyz** (backup: https://gestura-air.pages.dev) · Built by [Moinul Studio](https://moinulstudio.xyz)

> First load downloads the free AI model (~8 MB). Use good light, keep your
> hand inside the camera frame, and switch to Lite mode on older laptops.
> Real-camera accuracy depends on your camera and lighting — try the
> no-camera demo first to learn the gestures.

Scroll with your hand, in the air. No mouse, no touch — your webcam sees your
hand, an on-device AI model (MediaPipe HandLandmarker) finds 21 hand landmarks,
and gestures become scrolling. **Camera frames are never uploaded** — everything
runs in your browser tab. Free forever: no account, no API key, no server.

## Gestures

| Gesture | Action |
|---|---|
| 🖐 Open palm, move up/down | Smooth velocity scroll (further from centre = faster) |
| 🤏 Pinch & hold | Grab the page and drag it |
| ✊ Fist, hold ~0.6 s | Lock / unlock scrolling |
| ✌ Two fingers, swipe | Jump to next / previous section |

Plus: calibration (your natural hand position becomes "stop"), sensitivity,
speed, invert, mirror, Lite quality mode for old laptops (320×240, throttled
inference), English/বাংলা UI, light/dark, PWA, keyboard fallback
(↑ ↓, PgUp/PgDn, L), and a virtual-hand demo that works with no camera at all.

## Modes

📖 Reading (long article) · 🖥 Slides (presentation) · 🖼 Gallery (cards)

## Run locally

```bash
npm run serve   # http://127.0.0.1:8791  (camera needs localhost or HTTPS)
npm test        # gesture-math unit tests (node --test)
```

## How it works

- `gesture.js` — pure, unit-tested gesture math: finger-extension ratios,
  pinch detection, dead-zone + quadratic scroll velocity, hold-to-toggle with
  release-to-rearm, time-windowed swipe detection.
- `app.js` — camera + MediaPipe tasks-vision from free CDN (jsDelivr, unpkg
  fallback), skeleton HUD, FPS meter, demo mode, i18n.
- Static site, $0 hosting on Cloudflare Pages. No secrets, no backend,
  no database, no tracking.

## Privacy

Hand tracking runs 100% on your device. No frames, images, or data leave the
tab. The only network requests are the page itself and the free AI model files.

## License

MIT © Moinul Islam / Moinul Studio
