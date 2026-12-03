const money = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
const date = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric" });
const dateTime = new Intl.DateTimeFormat("es-MX", {
  day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
});

export const formatMoney = (n) => money.format(Number(n) || 0);
export const formatDate = (iso) => (iso ? date.format(new Date(iso)) : "—");
export const formatDateTime = (iso) => (iso ? dateTime.format(new Date(iso)) : "—");
