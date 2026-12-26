import { useState } from "react";
import type { Category, HistoricalEvent, Region } from "../types";
import { CATEGORY_META, CATEGORIES, MAX_YEAR, MIN_YEAR, REGION_META, REGIONS, clampYear, polygonPath, project } from "../types";
import { LANDMASSES } from "../data/world";

interface Props {
  onAdd: (e: HistoricalEvent) => void;
  onClose: () => void;
  suggestedYear: number;
}

const blank = {
  title: "", place: "", summary: "", hook: "", tension: "", cast: "", legacy: "", motif: "",
  lat: "20", lon: "0", category: "culture" as Category, region: "global" as Region, bce: false, yearText: "1200",
};

export default function AddEventModal({ onAdd, onClose, suggestedYear }: Props) {
  const [f, setF] = useState({ ...blank, yearText: String(Math.abs(suggestedYear)), bce: suggestedYear < 0 });
  const [err, setErr] = useState("");
  const [showStory, setShowStory] = useState(false);
  const set = (k: keyof typeof f, v: string | boolean) => setF((prev) => ({ ...prev, [k]: v }));

  const pick = (evt: React.MouseEvent<SVGSVGElement>) => {
    const r = evt.currentTarget.getBoundingClientRect();
    const x = ((evt.clientX - r.left) / r.width) * 1000;
    const y = ((evt.clientY - r.top) / r.height) * 500;
    const lon = Math.round(((x / 1000) * 360 - 180) * 10) / 10;
    const lat = Math.round((90 - (y / 500) * 180) * 10) / 10;
    set("lon", String(lon)); set("lat", String(lat));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const yearNum = Number(f.yearText);
    const lat = Number(f.lat), lon = Number(f.lon);
    if (!f.title.trim()) return setErr("Give the event a title.");
    if (!Number.isFinite(yearNum) || !Number.isInteger(yearNum)) return setErr("Year must be a whole number.");
    const year = f.bce ? -Math.abs(yearNum) : Math.abs(yearNum);
    if (year < MIN_YEAR() || year > MAX_YEAR()) return setErr(`Year must be between 3000 BCE and ${MAX_YEAR()} CE.`);
    if (!Number.isFinite(lat) || lat < -89 || lat > 89 || !Number.isFinite(lon) || lon < -180 || lon > 180) return setErr("Latitude must be −89..89 and longitude −180..180.");
    const summary = f.summary.trim() || "A moment worth mapping, added by a curator.";
    onAdd({
      id: `user:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 7)}`,
      title: f.title.trim(), year: clampYear(year), category: f.category, region: f.region,
      lat, lon, place: f.place.trim() || "Unspecified location", summary,
      hook: f.hook.trim() || `Why did this moment in ${f.place.trim() || "this place"} matter to the people who lived through it?`,
      tension: f.tension.trim() || "the old order against an untested alternative",
      cast: f.cast.trim() || "the people on both sides of the change",
      legacy: f.legacy.trim() || "a consequence that outlived its moment",
      motif: f.motif.trim() || "one weathered object held up to the light",
      custom: true,
    });
  };

  const [mx, my] = project(Number(f.lon) || 0, Number(f.lat) || 0);

  return (
    <div className="fixed inset-0 z-50 bg-[#040a0e]/80 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="card rounded-lg w-full max-w-[860px] my-4 shadow-2xl shadow-black/60 fade-in">
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#20313d]">
          <div>
            <div className="mono text-[9px] tracking-[0.24em] text-[#63808f]">CURATE THE ATLAS</div>
            <h2 className="serif text-[22px]">Add your own event</h2>
          </div>
          <button className="btn btn-ghost !text-[18px]" onClick={onClose}>×</button>
        </div>

        <form onSubmit={submit} className="p-5 grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-3">
          <div className="md:col-span-2">
            <label className="field-label">Title *</label>
            <input className="field" value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. The first public railway opens" maxLength={140} />
          </div>

          <div>
            <label className="field-label">Year *</label>
            <div className="flex gap-2">
              <input className="field mono" type="number" value={f.yearText} onChange={(e) => set("yearText", e.target.value)} />
              <select className="field !w-[90px] mono" value={f.bce ? "bce" : "ce"} onChange={(e) => set("bce", e.target.value === "bce")}>
                <option value="ce">CE</option><option value="bce">BCE</option>
              </select>
            </div>
          </div>
          <div>
            <label className="field-label">Category</label>
            <select className="field" value={f.category} onChange={(e) => set("category", e.target.value)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_META[c].glyph} {CATEGORY_META[c].label}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label">Region</label>
            <select className="field" value={f.region} onChange={(e) => set("region", e.target.value)}>
              {REGIONS.map((r) => <option key={r} value={r}>{REGION_META[r]}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label">Place name</label>
            <input className="field" value={f.place} onChange={(e) => set("place", e.target.value)} placeholder="e.g. Manchester" />
          </div>

          <div className="md:col-span-2">
            <label className="field-label">What happened * (your own words)</label>
            <textarea className="field min-h-[68px] resize-y" value={f.summary} onChange={(e) => set("summary", e.target.value)} placeholder="One or two sentences, written by you." maxLength={600} />
          </div>

          <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="field-label">Coordinates — click the map or type</label>
              <div className="flex gap-2 mb-2">
                <input className="field mono !text-[12px]" type="number" step="0.1" value={f.lat} onChange={(e) => set("lat", e.target.value)} title="Latitude" />
                <input className="field mono !text-[12px]" type="number" step="0.1" value={f.lon} onChange={(e) => set("lon", e.target.value)} title="Longitude" />
              </div>
              <svg viewBox="0 0 1000 500" preserveAspectRatio="none" onClick={pick} className="w-full h-[130px] rounded border border-[#29414f] cursor-crosshair bg-[#0c1c25]">
                {LANDMASSES.map((l) => <path key={l.id} d={polygonPath(l.points)} className="land" />)}
                {[-60, -30, 0, 30, 60].map((lat) => <line key={lat} x1="0" y1={project(0, lat)[1]} x2="1000" y2={project(0, lat)[1]} className="graticule" />)}
                <circle cx={mx} cy={my} r="9" fill="none" stroke="#f0c77e" strokeWidth="2" />
                <circle cx={mx} cy={my} r="3" fill="#f0c77e" />
              </svg>
              <div className="mono text-[9px] text-[#63808f] mt-1">LAT {f.lat || 0}° · LON {f.lon || 0}°</div>
            </div>
            <div className="flex flex-col gap-2">
              <label className="field-label">Story ingredients (optional — the brief fills gaps for you)</label>
              <input className="field" value={f.hook} onChange={(e) => set("hook", e.target.value)} placeholder="Hook: one punchy question or line" maxLength={400} />
              <button type="button" className="btn self-start" onClick={() => setShowStory((v) => !v)}>{showStory ? "− Hide" : "+ More"} story fields</button>
              {showStory && <>
                <input className="field" value={f.tension} onChange={(e) => set("tension", e.target.value)} placeholder="Central tension" />
                <input className="field" value={f.cast} onChange={(e) => set("cast", e.target.value)} placeholder="Who's in the scene" />
                <input className="field" value={f.legacy} onChange={(e) => set("legacy", e.target.value)} placeholder="What outlasted it" />
                <input className="field" value={f.motif} onChange={(e) => set("motif", e.target.value)} placeholder="Recurring visual motif" />
              </>}
              <div className="text-[11px] text-[#7f98a7] mt-auto">Saved to this browser's localStorage. Export your events as JSON to keep a portable copy.</div>
            </div>
          </div>

          {err && <div className="md:col-span-2 text-[12px] text-[#e8796f] border border-[#e8796f]/40 rounded px-3 py-2">{err}</div>}

          <div className="md:col-span-2 flex justify-end gap-2 pt-3 border-t border-[#20313d]">
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn active">+ Add to atlas</button>
          </div>
        </form>
      </div>
    </div>
  );
}
