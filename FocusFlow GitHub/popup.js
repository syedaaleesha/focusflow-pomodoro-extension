const DEFAULT_MINUTES = { focus: 25, short: 5, long: 15 };
const RING_CIRCUMFERENCE = 2 * Math.PI * 90; // r=90

const QUOTES = [
  "Small steps every day lead to big results.",
  "Discipline beats motivation.",
  "Focus on progress, not perfection.",
  "One session at a time.",
  "Consistency is the real superpower.",
  "You don't have to be perfect, just consistent.",
  "Rest is part of the process too."
];

const timerText = document.getElementById('timerText');
const ringProgress = document.getElementById('ringProgress');
const startBtn = document.getElementById('startBtn');
const resetBtn = document.getElementById('resetBtn');
const modeTabs = document.querySelectorAll('.mode-tab');
const sessionsTodayEl = document.getElementById('sessionsToday');
const totalSessionsEl = document.getElementById('totalSessions');
const muteBtn = document.getElementById('muteBtn');
const settingsBtn = document.getElementById('settingsBtn');
const settingsPanel = document.getElementById('settingsPanel');
const focusInput = document.getElementById('focusInput');
const shortInput = document.getElementById('shortInput');
const longInput = document.getElementById('longInput');
const autoStartInput = document.getElementById('autoStartInput');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');
const quoteBox = document.getElementById('quoteBox');

ringProgress.style.strokeDasharray = RING_CIRCUMFERENCE;

let tickInterval = null;
let customMinutes = { ...DEFAULT_MINUTES };
let soundPlayedForThisCompletion = false;

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const s = Math.floor(totalSeconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function updateRing(remaining, total) {
  const fraction = Math.max(0, Math.min(1, remaining / total));
  const offset = RING_CIRCUMFERENCE * (1 - fraction);
  ringProgress.style.strokeDashoffset = offset;
}

function setActiveTab(mode) {
  modeTabs.forEach(tab => {
    tab.classList.toggle('active', tab.dataset.mode === mode);
  });
}

function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const playTone = (freq, startTime, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.25, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      osc.connect(gain).connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration);
    };
    const now = ctx.currentTime;
    playTone(880, now, 0.18);
    playTone(1108, now + 0.2, 0.22);
  } catch (e) {
    // Audio not available in this context; fail silently.
  }
}

function showQuoteIfBreak(mode) {
  if (mode === 'short' || mode === 'long') {
    const q = QUOTES[Math.floor(Math.random() * QUOTES.length)];
    quoteBox.textContent = `"${q}"`;
  } else {
    quoteBox.textContent = '';
  }
}

function loadSettingsIntoInputs() {
  chrome.storage.local.get(['customMinutes'], (data) => {
    if (data.customMinutes) {
      customMinutes = data.customMinutes;
    }
    focusInput.value = customMinutes.focus;
    shortInput.value = customMinutes.short;
    longInput.value = customMinutes.long;
  });
}

function render() {
  chrome.storage.local.get(
    ['mode', 'running', 'endTime', 'remainingSeconds', 'sessionsToday', 'totalSessions', 'muted', 'customMinutes'],
    (data) => {
      const mode = data.mode || 'focus';
      if (data.customMinutes) customMinutes = data.customMinutes;
      const totalSeconds = customMinutes[mode] * 60;
      setActiveTab(mode);
      showQuoteIfBreak(mode);

      sessionsTodayEl.textContent = data.sessionsToday || 0;
      totalSessionsEl.textContent = data.totalSessions || 0;

      muteBtn.textContent = data.muted ? '🔕' : '🔔';
      muteBtn.classList.toggle('muted', !!data.muted);

      let remaining;
      if (data.running && data.endTime) {
        remaining = Math.max(0, Math.round((data.endTime - Date.now()) / 1000));
      } else {
        remaining = data.remainingSeconds != null ? data.remainingSeconds : totalSeconds;
      }

      timerText.textContent = formatTime(remaining);
      updateRing(remaining, totalSeconds);
      startBtn.textContent = data.running ? 'Pause' : 'Start';

      if (tickInterval) clearInterval(tickInterval);
      if (data.running) {
        soundPlayedForThisCompletion = false;
        tickInterval = setInterval(() => {
          chrome.storage.local.get(['endTime', 'running', 'muted'], (d2) => {
            if (!d2.running || !d2.endTime) {
              clearInterval(tickInterval);
              render();
              return;
            }
            const rem = Math.max(0, Math.round((d2.endTime - Date.now()) / 1000));
            timerText.textContent = formatTime(rem);
            updateRing(rem, totalSeconds);
            if (rem <= 0) {
              if (!soundPlayedForThisCompletion && !d2.muted) {
                playBeep();
                soundPlayedForThisCompletion = true;
              }
              clearInterval(tickInterval);
              setTimeout(render, 300); // let background.js settle the completed state
            }
          });
        }, 1000);
      }
    }
  );
}

modeTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const mode = tab.dataset.mode;
    chrome.storage.local.get(['running'], (data) => {
      if (data.running) return; // don't allow switching mid-session
      const totalSeconds = customMinutes[mode] * 60;
      chrome.storage.local.set({
        mode,
        remainingSeconds: totalSeconds,
        running: false,
        endTime: null
      }, render);
    });
  });
});

startBtn.addEventListener('click', () => {
  chrome.storage.local.get(['mode', 'running', 'remainingSeconds', 'customMinutes'], (data) => {
    const mode = data.mode || 'focus';
    if (data.customMinutes) customMinutes = data.customMinutes;
    const totalSeconds = customMinutes[mode] * 60;

    if (data.running) {
      // Pause
      chrome.storage.local.get(['endTime'], (d2) => {
        const remaining = Math.max(0, Math.round((d2.endTime - Date.now()) / 1000));
        chrome.storage.local.set({ running: false, endTime: null, remainingSeconds: remaining }, render);
        chrome.alarms.clear('pomodoroDone');
      });
    } else {
      // Start
      const remaining = data.remainingSeconds != null ? data.remainingSeconds : totalSeconds;
      const endTime = Date.now() + remaining * 1000;
      chrome.storage.local.set({ running: true, endTime }, render);
      chrome.alarms.create('pomodoroDone', { delayInMinutes: Math.max(remaining / 60, 0.02) });
    }
  });
});

resetBtn.addEventListener('click', () => {
  chrome.storage.local.get(['mode', 'customMinutes'], (data) => {
    const mode = data.mode || 'focus';
    if (data.customMinutes) customMinutes = data.customMinutes;
    const totalSeconds = customMinutes[mode] * 60;
    chrome.storage.local.set({
      running: false,
      endTime: null,
      remainingSeconds: totalSeconds
    }, render);
    chrome.alarms.clear('pomodoroDone');
  });
});

muteBtn.addEventListener('click', () => {
  chrome.storage.local.get(['muted'], (data) => {
    chrome.storage.local.set({ muted: !data.muted }, render);
  });
});

settingsBtn.addEventListener('click', () => {
  settingsPanel.classList.toggle('open');
  if (settingsPanel.classList.contains('open')) {
    loadSettingsIntoInputs();
  }
});

saveSettingsBtn.addEventListener('click', () => {
  const newMinutes = {
    focus: Math.max(1, parseInt(focusInput.value, 10) || DEFAULT_MINUTES.focus),
    short: Math.max(1, parseInt(shortInput.value, 10) || DEFAULT_MINUTES.short),
    long: Math.max(1, parseInt(longInput.value, 10) || DEFAULT_MINUTES.long)
  };
  chrome.storage.local.get(['mode', 'running'], (data) => {
    const mode = data.mode || 'focus';
    const updates = {
      customMinutes: newMinutes,
      autoStart: autoStartInput.checked
    };
    if (!data.running) {
      updates.remainingSeconds = newMinutes[mode] * 60;
    }
    chrome.storage.local.set(updates, () => {
      settingsPanel.classList.remove('open');
      render();
    });
  });
});

chrome.storage.local.get(['autoStart'], (data) => {
  autoStartInput.checked = !!data.autoStart;
});

loadSettingsIntoInputs();
render();
