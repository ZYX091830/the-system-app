(() => {
  const Cap = window.Capacitor;
  const isNative = !!(Cap && typeof Cap.isNativePlatform === "function" && Cap.isNativePlatform());
  if (!isNative) return;

  const LN = Cap.Plugins && Cap.Plugins.LocalNotifications;
  if (!LN) return;

  let nextId = Math.floor(Date.now() % 1000000);
  const getId = () => (nextId = (nextId + 1) % 2000000000);

  async function ensurePermission() {
    try {
      const status = await LN.checkPermissions();
      if (status.display !== "granted") {
        const req = await LN.requestPermissions();
        return req.display === "granted";
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  async function notifyNow(title, body, extra) {
    const ok = await ensurePermission();
    if (!ok) return false;
    try {
      await LN.schedule({
        notifications: [{
          id: getId(),
          title: String(title || "The System"),
          body: String(body || ""),
          schedule: { at: new Date(Date.now() + 250) },
          extra: extra || {}
        }]
      });
      return true;
    } catch (e) {
      return false;
    }
  }

  async function scheduleDaily(id, title, body, hour, minute, extra) {
    const ok = await ensurePermission();
    if (!ok) return false;
    try {
      await LN.cancel({ notifications: [{ id }] }).catch(() => {});
      await LN.schedule({
        notifications: [{
          id,
          title: String(title || "The System"),
          body: String(body || ""),
          schedule: {
            on: { hour: Number(hour), minute: Number(minute) },
            repeats: true,
            allowWhileIdle: true
          },
          extra: extra || {}
        }]
      });
      return true;
    } catch (e) {
      return false;
    }
  }

  async function cancelReminder(id) {
    try {
      await LN.cancel({ notifications: [{ id }] });
    } catch (e) {}
  }

  window.CapNotify = {
    isNative: true,
    ensurePermission,
    notifyNow,
    scheduleDaily,
    cancel: cancelReminder
  };

  function NativeNotification(title, options = {}) {
    notifyNow(title, options.body || "", options.data || {});
  }
  NativeNotification.permission = "granted";
  NativeNotification.requestPermission = async () => ((await ensurePermission()) ? "granted" : "denied");
  window.Notification = NativeNotification;

  const TAB_BODY = {
    home: "Time to log today's steps and check in.",
    money: "Time to record today's wallet transactions.",
    goals: "Check in on your Providence goals.",
    todos: "Review your active Quests.",
    journal: "Take a minute to write in your Journal.",
    focus: "Time for a focused session."
  };

  window.syncCapDailyReminders = async () => {
    try {
      const saved = JSON.parse(localStorage.getItem("the_system_productivity_v2") || "{}");
      const list = Array.isArray(saved.dailyReminders) ? saved.dailyReminders : [];
      // Cancel previously scheduled reminder slots (up to 40) to avoid orphan alarms
      const cancelList = [];
      for (let i = 0; i < 40; i++) cancelList.push({ id: 9100 + i });
      await LN.cancel({ notifications: cancelList }).catch(() => {});

      for (let i = 0; i < list.length && i < 40; i++) {
        const r = list[i];
        if (!r || !r.enabled || !r.time) continue;
        const [hh, mm] = String(r.time).split(":").map(Number);
        if (!Number.isFinite(hh) || !Number.isFinite(mm)) continue;
        const title = r.label || r.title || "System Reminder";
        const target = r.target || r.tab || "home";
        const body = r.message || TAB_BODY[target] || "Daily reminder from The System.";
        await scheduleDaily(9100 + i, title, body, hh, mm, { tab: target });
      }
      return true;
    } catch (e) {
      return false;
    }
  };

  // Route tapped notification directly to the right tab inside the app
  try {
    LN.addListener("localNotificationActionPerformed", (ev) => {
      const tab = ev?.notification?.extra?.tab;
      if (!tab) return;
      if (tab === "home" || tab === "today") {
        document.querySelector('#dock [data-k="home"]')?.click();
      } else if (typeof window.goTab === "function") {
        window.goTab(tab);
      } else {
        document.querySelector(`[data-tab="${tab}"]`)?.click();
      }
    });
  } catch (e) {}

  window.addEventListener("load", () => {
    ensurePermission().then(() => {
      setTimeout(() => {
        if (typeof window.syncCapDailyReminders === "function") window.syncCapDailyReminders();
      }, 1000);
    });
  });
})();