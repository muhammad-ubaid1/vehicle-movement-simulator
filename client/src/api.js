const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

async function request(url, options = {}) {
  const response = await fetch(`${API_BASE}${url}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || `Request failed: ${response.status}`);
  }

  return response.status === 204 ? null : response.json();
}

export const getSimulations = () => request("/simulations");

export const saveSimulation = (simulation) =>
  request("/simulations", {
    method: "POST",
    body: JSON.stringify(simulation)
  });

export const deleteSimulation = (id) =>
  request(`/simulations/${id}`, { method: "DELETE" });
