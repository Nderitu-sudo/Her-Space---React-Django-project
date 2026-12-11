const BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export const TOPICS = [
  { value: "general", label: "General" },
  { value: "menstrual", label: "Menstrual health" },
  { value: "hygiene", label: "Hygiene & wellbeing" },
  { value: "career", label: "Career" },
  { value: "education", label: "Education" },
  { value: "opinions", label: "Opinions" },
];
export const topicLabel = (value) => TOPICS.find((t) => t.value === value)?.label ?? value;

export const isLoggedIn = () => !!localStorage.getItem("access");
export function logout() {
  ["access", "refresh", "username"].forEach((k) => localStorage.removeItem(k));
}

function send(path, { method = "GET", body, auth = false } = {}) {
  const isForm = body instanceof FormData;
  const headers = isForm ? {} : { "Content-Type": "application/json" };
  const token = localStorage.getItem("access");
  if (auth && token) headers.Authorization = `Bearer ${token}`;
  return fetch(`${BASE}/api${path}`, {
    method,
    headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });
}


// Login tokens expire quickly, so we quietly swap in a fresh one when that happens.
async function refreshAccess() {
  const refresh = localStorage.getItem("refresh");
  if (!refresh) return false;
  try {
    const res = await fetch(`${BASE}/api/token/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    localStorage.setItem("access", data.access);
    if (data.refresh) localStorage.setItem("refresh", data.refresh);
    return true;
  } catch {
    return false;
  }
}

// Pass { auth: true } to send the login token. Leave it out for register and login.
export async function api(path, options = {}) {
  let res = await send(path, options);
  if (res.status === 401 && options.auth && localStorage.getItem("access")) {
    if (await refreshAccess()) res = await send(path, options);
    else logout();
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw { ...data, status: res.status };
  return data;
}

export function errorText(err) {
  if (err instanceof TypeError) return "Can’t reach the server. Is Django running?";
  if (err && err.status === 401) return "Please log in again.";
  if (err && err.detail) return String(err.detail);
  const entry = err && typeof err === "object" ? Object.entries(err).find(([k]) => k !== "status") : null;
  if (!entry) return "Something went wrong. Please try again.";
  return Array.isArray(entry[1]) ? entry[1][0] : String(entry[1]);
}

export function timeAgo(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso)) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} ${h === 1 ? "hour" : "hours"} ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} ${d === 1 ? "day" : "days"} ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
