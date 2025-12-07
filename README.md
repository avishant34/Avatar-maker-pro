# Avatar Maker — PRO (Client-side)

This is a client-side Avatar Maker demo with many enhanced filters and quality-of-life features.
It runs entirely in the browser — no servers required.

## Features included
- Multiple enhanced filters: pixelate, posterize (cartoon), sketch, neon, vector-ish
- Background remove (heuristic) — client side, not perfect but fast
- Upscale (nearest neighbor scaling) — fast, not ML
- Premium style gating simulated via localStorage (demo unlock)
- Templates (frame overlays) with premium labels
- Dark/Light theme toggle
- PNG / WEBP download

## How to use
1. Open `index.html` in your browser (or host using GitHub Pages).
2. Upload a clear face image.
3. Choose style, background, and size.
4. Click "Apply Style", then download.

## Notes & upgrades
- For real ML-based anime/cartoonify/upscaling, a server or hosted ML API is required. I can integrate that for you (paid option).
- The premium lock is local-only in this demo. To accept payments integrate Razorpay and a backend webhook to mark accounts as premium.

## License
MIT
