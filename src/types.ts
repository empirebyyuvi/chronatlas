export type Category =
  | "empire"
  | "invention"
  | "trade"
  | "exploration"
  | "conflict"
  | "culture"
  | "science"
  | "catastrophe";

export type Region =
  | "africa"
  | "americas"
  | "asia"
  | "europe"
  | "middle-east"
  | "oceania"
  | "global";

export type EraId = "ancient" | "classical" | "medieval" | "early-modern" | "industrial" | "modern" | "contemporary";

export interface HistoricalEvent {
  id: string;
  title: string;
  year: number;
  category: Category;
  region: Region;
  lat: number;
  lon: number;
  place: string;
  summary: string;
  hook: string;
  tension: string;
  cast: string;
  legacy: string;
  motif: string;
  custom?: boolean;
}

export interface Empire {
  id: string;
  name: string;
  start: number;
  end: number;
  color: string;
  center: [number, number];
  note: string;
  polygon: [number, number][];
}

export interface TradeRoute {
  id: string;
  name: string;
  start: number;
  end: number;
  note: string;
  points: [number, number][];
}

export interface Settings {
  year: number;
  window: number;
  speed: number;
  eras: EraId[];
  categories: Category[];
  regions: Region[];
  showEmpires: boolean;
  showRoutes: boolean;
  showGrid: boolean;
}

export const CATEGORY_META: Record<Category, { label: string; color: string; glyph: string; desc: string }> = {
  empire: { label: "Empires & Power", color: "#e8b464", glyph: "◆", desc: "States, dynasties, rulers and political orders" },
  invention: { label: "Invention", color: "#7fc8f5", glyph: "✳", desc: "Tools, techniques and technologies" },
  trade: { label: "Trade & Exchange", color: "#5fd0c0", glyph: "⇄", desc: "Routes, goods, markets and money" },
  exploration: { label: "Exploration", color: "#a7d18b", glyph: "➤", desc: "Voyages, crossings and first contacts" },
  conflict: { label: "Conflict", color: "#e8796f", glyph: "⚔", desc: "Wars, revolts and upheavals" },
  culture: { label: "Culture & Ideas", color: "#c79bf0", glyph: "❋", desc: "Art, writing, belief and movements" },
  science: { label: "Science", color: "#f0d06b", glyph: "◈", desc: "Discovery, measurement and medicine" },
  catastrophe: { label: "Catastrophe", color: "#f0946f", glyph: "✷", desc: "Plagues, disasters and collapses" },
};

export const CATEGORIES = Object.keys(CATEGORY_META) as Category[];

export const REGION_META: Record<Region, string> = {
  africa: "Africa",
  americas: "Americas",
  asia: "Asia",
  europe: "Europe",
  "middle-east": "Middle East",
  oceania: "Oceania",
  global: "Global",
};
export const REGIONS = Object.keys(REGION_META) as Region[];

export const ERAS: { id: EraId; label: string; start: number; end: number; color: string }[] = [
  { id: "ancient", label: "Ancient", start: MIN_YEAR(), end: -800, color: "#6f9fb5" },
  { id: "classical", label: "Classical", start: -800, end: 500, color: "#e8b464" },
  { id: "medieval", label: "Medieval", start: 500, end: 1400, color: "#c79bf0" },
  { id: "early-modern", label: "Early Modern", start: 1400, end: 1750, color: "#5fd0c0" },
  { id: "industrial", label: "Industrial", start: 1750, end: 1914, color: "#a7d18b" },
  { id: "modern", label: "Modern", start: 1914, end: 1990, color: "#e8796f" },
  { id: "contemporary", label: "Contemporary", start: 1990, end: MAX_YEAR(), color: "#7fc8f5" },
];

export function MIN_YEAR() { return -3000; }
export function MAX_YEAR() { return 2025; }

export const DEFAULT_SETTINGS: Settings = {
  year: 1450,
  window: 100,
  speed: 1,
  eras: ERAS.map((e) => e.id),
  categories: [...CATEGORIES],
  regions: [...REGIONS],
  showEmpires: true,
  showRoutes: true,
  showGrid: true,
};

export function yearLabel(year: number): string {
  const y = Math.round(year);
  return y < 0 ? `${Math.abs(y)} BCE` : `${y} CE`;
}

export function centuryOf(year: number): number {
  return Math.floor(year / 100) * 100;
}

export function centuryLabel(century: number): string {
  const ordinal = (n: number) => {
    const mod100 = n % 100;
    const suffix = mod100 >= 11 && mod100 <= 13 ? "th" : n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th";
    return `${n}${suffix}`;
  };
  return century < 0 ? `${ordinal(Math.abs(century) / 100)} c. BCE` : `${ordinal(century / 100 + 1)} c. CE`;
}

export function eraOf(year: number): EraId {
  const era = ERAS.find((e) => year >= e.start && year < e.end);
  return era ? era.id : "contemporary";
}

/** Equirectangular projection onto the 1000 x 500 map viewBox. */
export function project(lon: number, lat: number): [number, number] {
  return [((lon + 180) / 360) * 1000, ((90 - lat) / 180) * 500];
}

export function polygonPath(points: [number, number][]): string {
  return points
    .map(([lon, lat], i) => {
      const [x, y] = project(lon, lat);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ") + " Z";
}

export function clampYear(y: number): number {
  return Math.min(MAX_YEAR(), Math.max(MIN_YEAR(), Math.round(y)));
}
