export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

export function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function formatMoney(amount, locale) {
  return new Intl.NumberFormat(locale, { style: "currency", currency: "INR" }).format(Number(amount || 0));
}

export function formatDate(value, locale) {
  return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

export function formatTime(value, locale) {
  const date = new Date(value);
  const formatter = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" });
  if (locale === "en-IN") return formatter.format(date);
  const parts = formatter.formatToParts(date);
  const period = date.getHours() < 12
    ? locale === "te-IN" ? "ఉదయం" : "सुबह"
    : locale === "te-IN" ? "సాయంత్రం" : "शाम";
  return `${parts.filter(part => part.type !== "dayPeriod").map(part => part.value).join("").trim()} ${period}`;
}
