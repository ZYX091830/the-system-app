(() => {
  const Cap = window.Capacitor;
  const isNative = !!(Cap && typeof Cap.isNativePlatform === "function" && Cap.isNativePlatform());
  if (!isNative) return;

  const LN = Cap.Plugins && Cap.Plugins.LocalNotifications;
  if (!LN) return;

  let nextId = Math.floor(Date.now() % 1000000);
  const getId = () => (nextId = (nextId + 1) % 2000000000);
  const SENT_KEY = "system_cap_warn_sent_v1";

  function loadSent() {
    try {
      const a = JSON.parse(localStorage.getItem(SENT_KEY) || "[]");
      return new Set(Array.isArray(a) ? a : []);
    } catch (e) {
      return new Set();
    }
  }
  function saveSent(set) {
    try {
      localStorage.setItem(SENT_KEY, JSON.stringify([...set].slice(-250)));
    } catch (e) {}
  }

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

  async function scheduleAt(id, title, body, timestampMs, extra) {
    const ok = await ensurePermission();
    if (!ok) return false;
    if (!Number.isFinite(timestampMs) || timestampMs <= Date.now() + 5000) return false;
    try {
      await LN.schedule({
        notifications: [{
          id,
          title: String(title || "System // Warning"),
          body: String(body || ""),
          schedule: { at: new Date(timestampMs), allowWhileIdle: true },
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

  // --- 1. Daily Input Reminders (IDs 9100..9139) ---
  window.syncCapDailyReminders = async () => {
    try {
      const saved = JSON.parse(localStorage.getItem("the_system_productivity_v2") || "{}");
      const list = Array.isArray(saved.dailyReminders) ? saved.dailyReminders : [];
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

  // --- 2. Warnings, Penalties, Deadlines & Bonus Quests (IDs 9200..9279) ---
  function readReminderItemsFromIDB() {
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open("system_reminders_db", 1);
        req.onupgradeneeded = () => {
          try { req.result.createObjectStore("kv"); } catch (e) {}
        };
        req.onerror = () => resolve([]);
        req.onsuccess = () => {
          try {
            const db = req.result;
            const g = db.transaction("kv").objectStore("kv").get("items");
            g.onsuccess = () => { db.close(); resolve(Array.isArray(g.result) ? g.result : []); };
            g.onerror = () => { db.close(); resolve([]); };
          } catch (e) { resolve([]); }
        };
      } catch (e) {
        resolve([]);
      }
    });
  }

  window.syncCapWarnings = async () => {
    try {
      const ok = await ensurePermission();
      if (!ok) return false;
      const items = await readReminderItemsFromIDB();
      const sent = loadSent();
      const now = Date.now();

      // Clear previously scheduled future warning slots before re-planning
      const clearSlots = [];
      for (let i = 0; i < 80; i++) clearSlots.push({ id: 9200 + i });
      await LN.cancel({ notifications: clearSlots }).catch(() => {});

      let slot = 9200;
      let changedSent = false;

      for (const x of items) {
        if (!x || !x.due) continue;
        const left = x.due - now;
        const grace = x.punishAt ? x.punishAt - now : 0;
        const tab = x.tab || "today";

        // Immediate alert checks (Bonus Quest, Penalty, active Warning)
        let stage = "", title = "System // Warning", body = "";
        if (x.kind === "offer") {
          if (left > 0) {
            stage = "offer";
            title = "System // Bonus Quest";
            body = "Bonus quest waiting: " + x.title;
          }
        } else if (x.kind === "penalty") {
          if (left > 0) {
            stage = "penalty";
            title = "System // Penalty Quest";
            body = "Penalty quest active: finish one focus session today.";
          }
        } else if (left < 0) {
          if (x.punishAt && grace > 0 && grace < 864e5) {
            stage = "grace";
            body = "Penalty within 24 hours: " + x.title;
          } else {
            stage = "late";
            body = "Overdue: " + x.title;
          }
        } else if (left < 36e5) {
          stage = "hour";
          body = "Due within 1 hour: " + x.title;
        } else if (left < 864e5) {
          stage = "day";
          body = "Due within 24 hours: " + x.title;
        }

        if (stage) {
          const key = `${x.id}|${x.due}|${stage}`;
          if (!sent.has(key)) {
            await notifyNow(title, body, { tab });
            sent.add(key);
            changedSent = true;
          }
        }

        // Future scheduled alarms (so alerts still fire when app is closed!)
        if (x.kind === "task" || x.kind === "scenario") {
          const t24 = x.due - 864e5;
          const t1  = x.due - 36e5;
          if (slot < 9280 && t24 > now + 15000 && !sent.has(`${x.id}|${x.due}|sched24`)) {
            await scheduleAt(slot++, "System // Warning", "Due within 24 hours: " + x.title, t24, { tab });
          }
          if (slot < 9280 && t1 > now + 15000 && !sent.has(`${x.id}|${x.due}|sched1`)) {
            await scheduleAt(slot++, "System // Warning", "Due within 1 hour: " + x.title, t1, { tab });
          }
          if (slot < 9280 && x.due > now + 15000) {
            await scheduleAt(slot++, "System // Warning", "Overdue: " + x.title, x.due, { tab });
          }
        }
      }

      if (changedSent) saveSent(sent);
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
        if (typeof window.syncCapWarnings === "function") window.syncCapWarnings();
      }, 1000);
    });
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      window.syncCapWarnings();
    }
  });
  setInterval(() => {
    if (typeof window.syncCapWarnings === "function") window.syncCapWarnings();
  }, 60000);
})();