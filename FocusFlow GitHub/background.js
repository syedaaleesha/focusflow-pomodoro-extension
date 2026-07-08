const ALARM_NAME = 'pomodoroDone';

function todayStr() {
  return new Date().toDateString();
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(null, (data) => {
    const defaults = {
      mode: 'focus',
      running: false,
      endTime: null,
      remainingSeconds: 25 * 60,
      sessionsToday: 0,
      totalSessions: 0,
      lastDate: todayStr(),
      customMinutes: { focus: 25, short: 5, long: 15 },
      muted: false,
      autoStart: false
    };
    chrome.storage.local.set({ ...defaults, ...data });
  });
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== ALARM_NAME) return;

  chrome.storage.local.get(
    ['mode', 'sessionsToday', 'totalSessions', 'lastDate', 'autoStart', 'customMinutes'],
    (data) => {
      let sessionsToday = data.sessionsToday || 0;
      let totalSessions = data.totalSessions || 0;
      let lastDate = data.lastDate || todayStr();
      const customMinutes = data.customMinutes || { focus: 25, short: 5, long: 15 };
      const finishedMode = data.mode || 'focus';

      if (lastDate !== todayStr()) {
        sessionsToday = 0;
        lastDate = todayStr();
      }

      // Only count a completed "Focus" session towards stats
      if (finishedMode === 'focus') {
        sessionsToday += 1;
        totalSessions += 1;
      }

      // Decide next mode: after focus -> short break, after any break -> focus
      const nextMode = finishedMode === 'focus' ? 'short' : 'focus';

      const update = {
        sessionsToday,
        totalSessions,
        lastDate
      };

      if (data.autoStart) {
        const nextSeconds = customMinutes[nextMode] * 60;
        update.mode = nextMode;
        update.running = true;
        update.endTime = Date.now() + nextSeconds * 1000;
        update.remainingSeconds = nextSeconds;
        chrome.alarms.create(ALARM_NAME, { delayInMinutes: Math.max(nextSeconds / 60, 0.02) });
      } else {
        update.running = false;
        update.endTime = null;
        update.mode = finishedMode; // stay on same mode, user starts manually
        update.remainingSeconds = customMinutes[finishedMode] * 60;
      }

      chrome.storage.local.set(update);

      const title = finishedMode === 'focus' ? 'Focus session complete! 🎉' : 'Break time is over!';
      const message = data.autoStart
        ? (finishedMode === 'focus' ? 'Nice work! Your break has started automatically.' : 'Break\u2019s over — your next focus session has started.')
        : (finishedMode === 'focus' ? 'Great work! Time for a break.' : 'Back to it — start your next focus session.');

      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon128.png',
        title: title,
        message: message,
        priority: 2
      });
    }
  );
});
