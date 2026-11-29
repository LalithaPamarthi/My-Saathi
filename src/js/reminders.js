import { localDateKey } from "./utils.js";

export function createReminderService({ getState, persist, render, notify, say, updateAssistant }) {
  function checkDueReminders() {
    const state = getState();
    if (!state) return;
    const canNotify = !document.hidden || "Notification" in window && Notification.permission === "granted";
    if (!canNotify) return;
    const now = new Date();
    const today = localDateKey(now);
    const currentMinute = now.getHours() * 60 + now.getMinutes();
    const due = state.reminders.filter(reminder => {
      if (!reminder.active || reminder.lastNotifiedDate === today) return false;
      if (reminder.date && reminder.date !== today) return false;
      const [hour, minute] = String(reminder.time || "").split(":").map(Number);
      if (!Number.isInteger(hour) || !Number.isInteger(minute)) return false;
      const scheduledMinute = hour * 60 + minute;
      return currentMinute >= scheduledMinute && currentMinute - scheduledMinute <= 15;
    });
    if (!due.length) return;

    for (const reminder of due) reminder.lastNotifiedDate = today;
    persist().catch(error => console.error("Could not save reminder notification status.", error));
    const spokenReminder = due.map(reminder => reminder.title).join(" and ");
    const message = `A gentle reminder: ${spokenReminder}.`;
    if (!document.hidden) {
      notify(message);
      say(message);
    }
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("A gentle reminder from My Saathi", { body: spokenReminder, tag: `my-saathi-${today}-${currentMinute}` });
    }
  }

  async function acknowledgeReminder(id) {
    const state = getState();
    const reminder = state.reminders.find(item => item.id === id);
    if (!reminder) return;
    reminder.acknowledged = !reminder.acknowledged;
    reminder.acknowledgedOn = reminder.acknowledged ? localDateKey() : "";
    await persist();
    render();
    const message = reminder.acknowledged
      ? `Thank you. I've recorded your acknowledgment for ${reminder.title}. This is self-reported.`
      : `Acknowledgment cleared for ${reminder.title}.`;
    updateAssistant(message);
    say(message);
  }

  return { checkDueReminders, acknowledgeReminder };
}
