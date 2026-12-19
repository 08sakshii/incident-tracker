import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

// Only send params that have a value; skip empty strings/undefined/null.
function cleanParams(params = {}) {
  const out = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") out[k] = v;
  });
  return out;
}

export async function getIncidents(params) {
  const res = await api.get("/incidents", { params: cleanParams(params) });
  return res.data;
}

export async function getStats() {
  const res = await api.get("/incidents/stats");
  return res.data;
}

export async function getIncident(id) {
  const res = await api.get(`/incidents/${id}`);
  return res.data;
}

export async function createIncident(data) {
  const res = await api.post("/incidents", data);
  return res.data;
}

export async function updateIncident(id, data) {
  const res = await api.put(`/incidents/${id}`, data);
  return res.data;
}

export async function changeStatus(id, status) {
  const res = await api.patch(`/incidents/${id}/status`, { status });
  return res.data;
}

export async function addNote(id, data) {
  const res = await api.post(`/incidents/${id}/notes`, data);
  return res.data;
}

export async function deleteIncident(id) {
  const res = await api.delete(`/incidents/${id}`);
  return res.data;
}
