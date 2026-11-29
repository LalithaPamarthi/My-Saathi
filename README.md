# My Saathi

My Saathi is a mobile-first independent-living assistant demo with separate senior and Family dashboards. It is a dependency-free vanilla JavaScript application with local intent handling, browser voice APIs, and IndexedDB storage.

## Features

- Senior and Family dashboards, responsive styling, and English (India), Telugu, and Hindi language switching.
- Browser speech recognition and speech synthesis where supported, with visible Idle, Listening, Processing, Speaking, and Error states.
- A text request fallback and local intent handling for grocery, ride, reminder, message, and call flows.
- Reminders, transaction history, receipts, privacy controls, and local demo data.
- Clearly labeled simulated orders, rides, calls, and messages. No provider, contact, payment, AI, or other paid API is connected.

## Project structure

```text
public/
  assets/
    images/
    icons/
  favicon.ico
src/
  js/
    app.js
    voice.js
    translations.js
    storage.js
    reminders.js
    transactions.js
    utils.js
  css/
    styles.css
  main.js
server/
  server.js
index.html
package.json
README.md
.gitignore
render.yaml
```

## Run locally

Requirements: Node.js 18 or newer.

```sh
npm ci
npm start
```

Open `http://localhost:4173`. The server binds to `0.0.0.0` and uses `PORT` when set. The app has no runtime npm dependencies or required secrets.

## Test the app

There is no separate automated test runner. For a local smoke test:

1. Run `npm start` and confirm the page, styles, and dashboard load.
2. Switch between the senior and Family views; change the language to English, Telugu, and Hindi.
3. Submit a text request such as `I need 2 kg tomatoes` and confirm the local assistant shows a simulated order summary without completing it until confirmation.
4. Open Reminders, acknowledge a reminder, then view transaction history and Sharing & privacy.
5. In a supported browser, use the microphone button, grant permission when prompted, and verify that the recognized words appear in the assistant panel. The page uses the browser Web Speech API; speech recognition can depend on browser support, network access, and installed speech services. Permission/network/silence errors are shown, and typing remains available.
6. Confirm that spoken replies use the selected language. Browser text-to-speech voices vary by device.

Use Chrome or Edge over `localhost` or HTTPS for microphone access. Unsupported browsers are not represented as having understood speech.

## Deploy publicly on Render

1. Push this project to a GitHub repository.
2. In Render, choose **New → Blueprint**, connect the repository, and deploy. Render reads `render.yaml`. For a manually created Web Service, set **Build Command** to `npm ci` and **Start Command** to `npm start`.
3. Open the public `onrender.com` service URL. Render provides HTTPS automatically; use that URL for microphone permission.

No environment secrets or API keys are needed. Render supplies `PORT`; the server binds to `0.0.0.0`.

## Prototype and privacy notes

- Data is stored in the browser's IndexedDB on that device. The Family role switch is a demonstration, not authentication or remote synchronization; do not enter sensitive personal, medical, or payment information.
- Reminders run only while the page is open or active. Medication acknowledgments are self-reported; My Saathi does not give medical advice.
- This project does not contact real grocery, ride, messaging, emergency, or payment services. All such actions are simulations and are labeled in the interface.
