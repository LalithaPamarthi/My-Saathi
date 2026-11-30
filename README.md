# My Saathi — A Little Help, Whenever You Need

**My Saathi** is a multilingual, voice-first independent living assistant designed to make everyday digital tasks simpler, more accessible, and more comfortable for senior citizens in India.

Built with accessibility, simplicity, and independence in mind, My Saathi offers a friendly interface for reminders, everyday requests, and voice-based interactions in English, Telugu, and Hindi.
**[Live Demo](mysaathi-sigma.vercel.app) | [GitHub Repository](https://github.com/LalithaPamarthi/My-Saathi)**

---

## About the Project

Many older adults face difficulties navigating digital applications, remembering everyday tasks, and accessing technology independently. My Saathi explores how a simple, voice-enabled interface can make technology more approachable.

The application features a dedicated senior interface and a family dashboard within a demo environment, combining voice interaction, local intent handling, reminders, and simulated everyday services.

## Features

- **Voice-first interaction** — Speak to the assistant using browser-based speech recognition where supported.
- **Multilingual experience** — Interface and spoken responses support English (India), Telugu, and Hindi.
- **Senior-friendly interface** — Responsive layouts, simplified navigation, and accessible interaction patterns.
- **Everyday assistance** — Local intent handling for groceries, rides, reminders, messages, and calls.
- **Reminders** — Create, manage, and acknowledge personal reminders.
- **Transaction history** — View demo records and receipts for simulated activities.
- **Family dashboard** — Switch between the senior and family demo views.
- **Text input fallback** — Use text requests when voice recognition is unavailable.
- **Privacy-conscious prototype** — Data is stored locally in the browser using IndexedDB.

## Demo Capabilities

| Capability | Description |
|---|---|
| Grocery requests | Simulated grocery request workflows |
| Ride assistance | Demo ride request interactions |
| Reminders | Reminder management and acknowledgment |
| Messages & calls | Simulated communication workflows |
| Transactions | Demo transaction history and receipts |
| Voice assistant | Browser speech recognition and speech synthesis |
| Language switching | English, Telugu, and Hindi |

> All service requests, payments, rides, calls, and messages are simulations. No real-world service provider is connected.

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Storage:** IndexedDB
- **Voice:** Web Speech API (browser-dependent)
- **Server:** Node.js (local development server)
- **Deployment:** Vercel

## Project Structure

```text
My-Saathi/
├── public/
│   └── assets/
│       ├── images/
│       └── icons/
├── src/
│   ├── js/
│   │   ├── app.js
│   │   ├── voice.js
│   │   ├── translations.js
│   │   ├── storage.js
│   │   ├── reminders.js
│   │   ├── transactions.js
│   │   └── utils.js
│   ├── css/
│   │   └── styles.css
│   └── main.js
├── server/
│   └── server.js
├── index.html
├── package.json
├── package-lock.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 18+
- A modern browser (Chrome or Edge recommended)

### Installation

Clone the repository:

```bash
git clone https://github.com/LalithaPamarthi/My-Saathi.git
cd My-Saathi
```

Install dependencies:

```bash
npm ci
```

Start the application:

```bash
npm start
```

Open your browser at:

http://localhost:4173

No API keys or paid services are required to run the current prototype.
### Run with Docker

Make sure Docker Desktop is running.

Build and start the container:

```bash
docker compose up --build
```

Open the application at:

http://localhost:8080

To stop the container:

```bash
docker compose down
```



## Voice Support

My Saathi uses browser-based speech recognition and speech synthesis.

Voice recognition availability and accuracy depend on the browser, operating system, language support, network connection, and microphone permissions.

For voice interaction, use Chrome or Edge over HTTPS or localhost and allow microphone access when prompted.

Text input remains available as an alternative.

## Deployment

The frontend can be deployed as a static web application using Vercel.

### Vercel Configuration

- Framework Preset: **Other**
- Root Directory: **`./`**
- Build Command: **Leave empty**
- Output Directory: **Leave empty**

Connect the GitHub repository to Vercel and deploy.

The current prototype does not require API keys or paid backend services.

## Privacy & Limitations

- Data is stored locally in the browser using IndexedDB.
- The Family dashboard is a demo role-switch, not a real authentication system or remote family synchronization.
- Reminders are dependent on the application being open or active.
- Reminder acknowledgment is self-reported.
- Grocery, ride, call, message, and payment flows are simulated.
- The application does not provide medical advice or emergency services.
- Avoid entering sensitive personal, medical, or financial information.

## Future Scope

- Reliable multilingual speech recognition for Indian languages.
- Secure family connectivity and remote synchronization.
- Real-world grocery and mobility service integrations.
- Improved offline voice assistance.
- Emergency contact workflows.
- Personalized accessibility settings.

## Author

**Lalitha Pamarthi**

B.Tech — Artificial Intelligence & Machine Learning

---

*My Saathi — Technology that supports independence, one conversation at a time.*
