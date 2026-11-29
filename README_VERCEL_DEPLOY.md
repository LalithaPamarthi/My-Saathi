# Vercel deployment notes for My Saathi

This repository is a browser-side prototype. The frontend consists of `index.html` and static files in `src/` and `public/` and does not require the custom Node HTTP server to be started on Vercel.

## Vercel project settings
- Framework Preset: Other
- Root Directory: `.`
- Build Command: leave blank (no build required)
- Output Directory: leave blank (use the project root/static files)
- Install Command: leave blank or default

The `vercel.json` file provides a fallback rewrite to `index.html`. Ensure static assets such as `/src/css/styles.css`, `/src/main.js`, and `/src/js/*.js` remain available as static files. If Vercel's project settings have an Output Directory configured (such as `public`), clear that override before redeploying.

The app's browser-local features and simulated workflows are not a remote backend. Browser speech recognition support still depends on browser/device support and permissions.
