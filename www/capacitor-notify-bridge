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
          title: String(title || "System Notification"),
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
          title: String(title || "System Reminder"),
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

  window.addEventListener("load", () => {
    ensurePermission();
  });

  window.syncCapDailyReminders = async () => {
    try {
      const saved = JSON.parse(localStorage.getItem("the_system_productivity_v2") || "{}");
      const list = Array.isArray(saved.dailyReminders) ? saved.dailyReminders : [];
      for (let i = 0; i < list.length; i++) {
        const r = list[i];
        const nid = 9100 + i;
        if (!r || !r.enabled || !r.time) {
          await cancelReminder(nid);
          continue;
        }
        const [hh, mm] = String(r.time).split(":").map(Number);
        if (Number.isFinite(hh) && Number.isFinite(mm)) {
          await scheduleDaily(nid, r.title || "System Reminder", r.message || r.label || "Time for your daily check-in.", hh, mm, { tab: r.tab || "today" });
        }
      }
    } catch (e) {}
  };

  try {
    LN.addListener("localNotificationActionPerformed", (ev) => {
      const tab = ev?.notification?.extra?.tab;
      if (tab && typeof window.goTab === "function") window.goTab(tab);
    });
  } catch (e) {}

  setTimeout(() => {
    if (typeof window.syncCapDailyReminders === "function") window.syncCapDailyReminders();
  }, 1500);
})();
