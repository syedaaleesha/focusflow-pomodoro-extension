# FocusFlow — Pomodoro Study Timer (Chrome Extension)

FocusFlow is a lightweight, elegant Chrome extension built to help students and professionals stay focused using the Pomodoro technique. It combines a clean, minimal UI with practical productivity features — all running natively inside the browser.

![Made with JavaScript](https://img.shields.io/badge/JavaScript-ES6-yellow)
![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## ✨ Features

- ⏱️ **Focus / Short Break / Long Break modes** — switch between 25/5/15 minute sessions
- ⚙️ **Custom durations** — set your own focus and break lengths
- 🔔 **Sound alerts** — get notified when a session ends (with mute toggle)
- 💬 **Motivational quotes** — shown during breaks to keep you inspired
- 🔁 **Auto-start** — automatically begin the next session
- 📊 **Session tracking** — see sessions completed today and in total
- 🌙 **Modern dark UI** — purple/blue gradient theme with animated progress ring

## 🛠️ Built With

- **JavaScript (ES6)** — core timer logic and state management
- **Chrome Extension APIs** — `chrome.storage`, `chrome.alarms`, `chrome.notifications`
- **HTML5 / CSS3** — custom UI with SVG-based circular progress ring
- **Manifest V3** — built on Chrome's latest extension architecture

## 🏗️ Architecture

```
pomodoro-extension/
├── manifest.json       # Extension configuration (Manifest V3)
├── background.js       # Service worker — handles alarms, notifications, session logic
├── popup.html           # Popup UI structure
├── popup.css            # Styling (dark theme, animated ring, settings panel)
├── popup.js              # Timer logic, UI state, settings, sound
└── icons/               # Extension icons (16/32/48/128px)
```

The timer state (mode, remaining time, session counts) is persisted in `chrome.storage.local`, and `chrome.alarms` ensures the timer completes accurately and fires a notification even if the popup is closed — a key challenge in building reliable Manifest V3 extensions, since service workers can be suspended at any time.

## 🚀 Installation

1. Clone or download this repository
2. Open Chrome and go to `chrome://extensions`
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked** and select the project folder
5. Pin the extension and start focusing!

## 📖 What I Learned

Building this project helped me understand:
- How Manifest V3 service workers differ from the old persistent background pages
- Managing asynchronous state with `chrome.storage` callbacks
- Designing a UI that updates in real time without a traditional framework
- Handling edge cases like the popup closing mid-session

## 📌 Roadmap

- [ ] Dark/Light theme toggle
- [ ] Weekly productivity statistics
- [ ] Sync sessions across devices with `chrome.storage.sync`
- [ ] Website blocker during focus sessions

## 📄 License

This project is licensed under the MIT License — feel free to use and modify it.

---

**Author:** Syeda Aleesha Raza
Computer Science Student, The University of Faisalabad
[LinkedIn](https://www.linkedin.com/in/syeda-aleesha-raza-91ab392a8) | itsaleesharaza@gmail.com
