// Capa de datos de EcoTrack.
// Con Supabase configurado guarda en PostgreSQL (tabla public.records) usando
// la API REST (PostgREST) sin librerías. Si no está configurado, usa
// localStorage como antes, para que la app nunca quede inutilizable.
const DB = (() => {
  const cfg = window.ECOTRACK_CONFIG || {};
  const url = String(cfg.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const key = String(cfg.SUPABASE_ANON_KEY || "").trim();
  const enabled = /^https:\/\/[^\s]+$/.test(url) && !url.includes("TU-PROYECTO") && key.length > 20 && !key.startsWith("TU_");

  const LOCAL_KEY = "ecotrack_records_lima_v2";      // historial previo
  const MIGRATED_KEY = "ecotrack_migrated_supabase_v1";
  const PAGE = 1000;                                  // límite por defecto de PostgREST

  // ---------- Supabase (REST) ----------
  async function request(path, { method = "GET", body, prefer } = {}) {
    const headers = { apikey: key, "Content-Type": "application/json" };
    if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`; // claves JWT clásicas
    if (prefer) headers.Prefer = prefer;
    const res = await fetch(`${url}/rest/v1/${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    if (!res.ok) throw new Error(`Supabase ${res.status}: ${(await res.text()).slice(0, 300)}`);
    if (res.status === 204) return null;
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }
  const num = v => (v === null || v === undefined || v === "" ? null : Number(v));
  function toRow(r) {
    return {
      id: r.id,
      date: r.date || new Date().toISOString().slice(0, 10),
      zone: r.zone, sector: r.sector || null, place: r.place || null,
      location_type: r.locationType || null,
      type: r.type, weight: Number(r.weight), destination: r.destination,
      severity: r.severity || null, status: r.status || null,
      bags: num(r.bags), frequency: r.frequency || null,
      observation: r.observation || null,
      lat: num(r.lat), lng: num(r.lng)
    };
  }
  function fromRow(r) {
    return {
      id: r.id, date: r.date || "", zone: r.zone, sector: r.sector || "", place: r.place || "",
      locationType: r.location_type || "", type: r.type, weight: Number(r.weight),
      destination: r.destination, severity: r.severity || "", status: r.status || "",
      bags: r.bags ?? "", frequency: r.frequency || "", observation: r.observation || "",
      lat: r.lat ?? null, lng: r.lng ?? null
    };
  }

  // ---------- localStorage (respaldo) ----------
  function localRead() {
    try { const d = JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]"); return Array.isArray(d) ? d.filter(r => r && r.zone) : []; }
    catch { return []; }
  }
  function localWrite(list) { localStorage.setItem(LOCAL_KEY, JSON.stringify(list)); }

  // ---------- API pública ----------
  async function list() {
    if (!enabled) return localRead();
    const all = [];
    for (let from = 0; ; from += PAGE) {
      const rows = await request(`records?select=*&order=date.desc,created_at.desc&limit=${PAGE}&offset=${from}`);
      all.push(...rows);
      if (rows.length < PAGE) break;
    }
    return all.map(fromRow);
  }
  async function insert(record) {
    if (!enabled) { localWrite([...localRead(), record]); return; }
    await request("records", { method: "POST", body: toRow(record), prefer: "return=minimal" });
  }
  async function remove(id) {
    if (!enabled) { localWrite(localRead().filter(r => r.id !== id)); return; }
    await request(`records?id=eq.${encodeURIComponent(id)}`, { method: "DELETE", prefer: "return=minimal" });
  }
  async function clear() {
    if (!enabled) { localWrite([]); return; }
    await request("records?id=not.is.null", { method: "DELETE", prefer: "return=minimal" });
  }
  // Sube a Supabase lo que hubiera en localStorage (una sola vez, sin duplicar IDs).
  async function pendingLocal() {
    if (!enabled || localStorage.getItem(MIGRATED_KEY)) return [];
    return localRead();
  }
  async function migrateLocal(rows) {
    await request("records?on_conflict=id", { method: "POST", body: rows.map(toRow), prefer: "resolution=ignore-duplicates,return=minimal" });
  }
  function markMigrated() { try { localStorage.setItem(MIGRATED_KEY, "1"); } catch {} }

  return { enabled, list, insert, remove, clear, pendingLocal, migrateLocal, markMigrated };
})();
