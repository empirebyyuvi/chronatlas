import type { Category, HistoricalEvent, Region, Settings } from "../types";
import { CATEGORIES, DEFAULT_SETTINGS, ERAS, MAX_YEAR, MIN_YEAR, REGIONS, clampYear } from "../types";

const KEY = "chronatlas.v1";

export interface Persisted {
  customEvents: HistoricalEvent[];
  settings: Settings;
  savedAt?: string;
}

export function loadPersisted(): Persisted {
  const fallback: Persisted = { customEvents: [], settings: { ...DEFAULT_SETTINGS }, savedAt: undefined };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      customEvents: Array.isArray(parsed.customEvents) ? parsed.customEvents.map(normaliseEvent).filter(Boolean) as HistoricalEvent[] : [],
      settings: normaliseSettings(parsed.settings),
      savedAt: parsed.savedAt,
    };
  } catch {
    return fallback;
  }
}

export function savePersisted(data: Omit<Persisted, "savedAt">): string {
  const savedAt = new Date().toISOString();
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...data, savedAt }));
  } catch {
    /* storage disabled — app stays fully functional in memory */
  }
  return savedAt;
}

export function clearPersisted() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

export function normaliseSettings(input: unknown): Settings {
  const s = (input && typeof input === "object" ? input : {}) as Partial<Settings>;
  const arr = <T extends string>(v: unknown, allowed: T[], fallback: T[]) =>
    Array.isArray(v) ? v.filter((x): x is T => allowed.includes(x as T)) : fallback;
  return {
    year: clampYear(typeof s.year === "number" && Number.isFinite(s.year) ? s.year : DEFAULT_SETTINGS.year),
    window: [25, 50, 100, 200, 400].includes(s.window ?? -1) ? s.window! : DEFAULT_SETTINGS.window,
    speed: [0.5, 1, 2, 5, 10].includes(s.speed ?? -1) ? s.speed! : DEFAULT_SETTINGS.speed,
    eras: arr(s.eras, ERAS.map((e) => e.id), DEFAULT_SETTINGS.eras),
    categories: arr(s.categories, CATEGORIES, DEFAULT_SETTINGS.categories),
    regions: arr(s.regions, REGIONS, DEFAULT_SETTINGS.regions),
    showEmpires: typeof s.showEmpires === "boolean" ? s.showEmpires : true,
    showRoutes: typeof s.showRoutes === "boolean" ? s.showRoutes : true,
    showGrid: typeof s.showGrid === "boolean" ? s.showGrid : true,
  };
}

export function normaliseEvent(raw: unknown): HistoricalEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const e = raw as Record<string, unknown>;
  const str = (v: unknown, fallback = "") => (typeof v === "string" ? v.slice(0, 600) : fallback);
  const year = Number(e.year);
  const lat = Number(e.lat);
  const lon = Number(e.lon);
  if (!str(e.title).trim() || !Number.isFinite(year) || year < MIN_YEAR() || year > MAX_YEAR()) return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const category = (CATEGORIES.includes(e.category as Category) ? e.category : "culture") as Category;
  const region = (REGIONS.includes(e.region as Region) ? e.region : "global") as Region;
  const id = str(e.id) || `user:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 7)}`;
  const summary = str(e.summary, "A moment worth mapping, added by a curator.");
  return {
    id,
    title: str(e.title).slice(0, 140),
    year: clampYear(year),
    category,
    region,
    lat: Math.max(-89, Math.min(89, lat)),
    lon: Math.max(-180, Math.min(180, lon)),
    place: str(e.place, "Unspecified location").slice(0, 140),
    summary,
    hook: str(e.hook, `Why did ${summary.toLowerCase()} matter to the people who lived through it?`).slice(0, 400),
    tension: str(e.tension, "the old order against an untested alternative").slice(0, 300),
    cast: str(e.cast, "the people on both sides of the change").slice(0, 300),
    legacy: str(e.legacy, "a consequence that outlived its moment").slice(0, 300),
    motif: str(e.motif, "one weathered object held up to the light").slice(0, 300),
    custom: true,
  };
}

export interface ImportResult {
  events: HistoricalEvent[];
  settings?: Settings;
  skipped: number;
  error?: string;
}

/** Accepts an exported ChronAtlas file, a bare event array, or an {events:[...]} object. */
export function parseImport(text: string): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { events: [], skipped: 0, error: "That file is not valid JSON." };
  }
  const obj = data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : null;
  const list = Array.isArray(data) ? data : obj && Array.isArray(obj.customEvents) ? obj.customEvents : obj && Array.isArray(obj.events) ? obj.events : null;
  if (!list) return { events: [], skipped: 0, error: "Expected an array of events or a ChronAtlas export with customEvents." };
  const events: HistoricalEvent[] = [];
  let skipped = 0;
  for (const item of list) {
    const norm = normaliseEvent(item);
    if (norm) events.push(norm);
    else skipped++;
  }
  return {
    events,
    settings: obj && obj.settings ? normaliseSettings(obj.settings) : undefined,
    skipped,
    error: events.length === 0 ? "No valid events found — each needs a title, year, lat and lon." : undefined,
  };
}

export function makeExport(customEvents: HistoricalEvent[], settings: Settings): string {
  return JSON.stringify(
    {
      format: "chronatlas-v1",
      exportedAt: new Date().toISOString(),
      note: "Custom events and dashboard settings from ChronAtlas. Built-in facts are bundled with the app.",
      settings,
      customEvents,
    },
    null,
    2
  );
}

export function download(filename: string, text: string) {
  const blob = new Blob([text], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
