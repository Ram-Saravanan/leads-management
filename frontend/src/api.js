// One helper for every API call: adds the JWT header and turns errors into exceptions.
// VITE_API_URL is set in the Vercel dashboard, e.g. https://my-api.vercel.app/api
const BASE = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

export async function api(path, { method = "GET", body } = {}) {
  const token = localStorage.getItem("token");
  const res = await fetch(BASE + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  // token expired or invalid while logged in -> clear the session and go to login
  if (res.status === 401 && token) {
    localStorage.clear();
    window.location.href = "/login";
  }
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}
