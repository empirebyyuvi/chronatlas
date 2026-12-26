import { useMemo, useState } from "react";
import WorldMap from "./WorldMap";
import type { EraId, HistoricalEvent, Settings } from "../types";
import { CATEGORY_META, CATEGORIES, ERAS, REGION_META, centuryOf, centuryLabel, eraOf, yearLabel } from "../types";
import { EMPIRES, TRADE_ROUTES } from "../data/world";
import { cn } from "../utils/cn";

interface Props {
  events: HistoricalEvent[];
  settings: Settings;
  onSelect: (e: HistoricalEvent) => void;
  onPickCentury: (c: number) => void;
}

type Mode = "era" | "century";

function centuries(events: HistoricalEvent[]) {
  const set = new Set<number>();
  for (let c = -3000; c <= 2000; c += 100) set.add(c);
  for (const e of events) set.add(centuryOf(e.year));
  return [...set].sort((a, b) => a - b);
}

export default function Compare({ events, settings, onSelect, onPickCentury }: Props) {
  const options = useMemo(() => centuries(events), [events]);
  const [mode, setMode] = useState<Mode>("era");
  const [cA, setCA] = useState(1200);
  const [cB, setCB] = useState(1900);
  const [eA, setEA] = useState<EraId>("medieval");
  const [eB, setEB] = useState<EraId>("modern");

  const describe = (key: number | EraId) => {
    if (mode === "era") {
      const er = ERAS.find((e) => e.id === key)!;
      return {
        title: er.label,
        sub: `${yearLabel(er.start)} – ${yearLabel(er.end)}`,
        mid: Math.round((er.start + er.end) / 2),
        list: events.filter((e) => e.year >= er.start && e.year < er.end).sort((x, y) => x.year - y.year),
        color: er.color,
      };
    }
    const c = key as number;
    const er = ERAS.find((e) => e.id === eraOf(c + 50))!;
    return {
      title: centuryLabel(c),
      sub: `${yearLabel(c)} – ${yearLabel(c + 99)}`,
      mid: c + 50,
      list: events.filter((e) => centuryOf(e.year) === c).sort((x, y) => x.year - y.year),
      color: er.color,
    };
  };

  const side = (d: ReturnType<typeof describe>) => {
    const list = d.list;
    const cats = CATEGORIES.map((cat) => ({ cat, n: list.filter((e) => e.category === cat).length })).sort((x, y) => y.n - x.n);
    const regions = new Set(list.map((e) => e.region));
    const empires = EMPIRES.filter((e) => d.mid >= e.start && d.mid <= e.end);
    const routes = TRADE_ROUTES.filter((r) => d.mid >= r.start && d.mid <= r.end);
    return { ...d, cats, regions, empires, routes };
  };

  const A = side(describe(mode === "era" ? eA : cA));
  const B = side(describe(mode === "era" ? eB : cB));

  const panels = [
    { label: "A", d: A, set: mode === "era" ? (v: string) => setEA(v as EraId) : (v: string) => setCA(Number(v)), value: mode === "era" ? eA : String(cA) },
    { label: "B", d: B, set: mode === "era" ? (v: string) => setEB(v as EraId) : (v: string) => setCB(Number(v)), value: mode === "era" ? eB : String(cB) },
  ];

  return (
    <div className="h-full overflow-y-auto p-4 lg:p-5 fade-in">
      <div className="max-w-[1600px] mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
          <div>
            <div className="mono text-[10px] tracking-[0.25em] text-[#63808f] mb-1">COMPARE / TWO WINDOWS ON THE WORLD</div>
            <h2 className="serif text-[30px] leading-none">Two eras, side by side</h2>
            <p className="text-[12px] text-[#8fa9b6] mt-1">Pick any two {mode === "era" ? "eras" : "centuries"} to see where power, invention and attention sat. Filters from the left rail still apply.</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex rounded-md overflow-hidden border border-[#263945]">
              <button className={cn("btn !rounded-none !border-0", mode === "era" && "active")} onClick={() => setMode("era")}>Eras</button>
              <button className={cn("btn !rounded-none !border-0", mode === "century" && "active")} onClick={() => setMode("century")}>Centuries</button>
            </div>
            <button className="btn" onClick={() => { if (mode === "era") { setEA(eB); setEB(eA); } else { setCA(cB); setCB(cA); } }}>⇄ Swap sides</button>
            <button className="btn active" onClick={() => onPickCentury(centuryOf(A.mid))}>Open {A.title} in atlas ↗</button>
          </div>
        </div>

        <div className="card rounded-lg px-4 py-3 mb-4 flex flex-wrap gap-x-8 gap-y-2 items-center text-[12px]">
          <span className="mono text-[9px] tracking-widest text-[#63808f]">AT A GLANCE</span>
          <span><span className="text-[#e8b464]">{A.title}</span> has <b>{A.list.length}</b> events; <span className="text-[#5fd0c0]">{B.title}</span> has <b>{B.list.length}</b>.</span>
          <span className="text-[#8fa9b6]">Dominant threads: <span style={{ color: CATEGORY_META[A.cats[0]?.cat ?? "culture"].color }}>{CATEGORY_META[A.cats[0]?.cat ?? "culture"].label}</span> vs <span style={{ color: CATEGORY_META[B.cats[0]?.cat ?? "culture"].color }}>{CATEGORY_META[B.cats[0]?.cat ?? "culture"].label}</span>.</span>
          <span className="text-[#8fa9b6]">On the map: {A.empires.length} / {B.empires.length} powers, {A.routes.length} / {B.routes.length} routes.</span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {panels.map(({ label, d, set, value }) => (
            <div key={label} className="card rounded-lg overflow-hidden flex flex-col">
              <div className="p-3 border-b border-[#20313d] flex flex-wrap items-center gap-2">
                <span className="mono text-[10px] w-6 h-6 rounded flex items-center justify-center border border-[#e8b464]/40 text-[#e8b464]">{label}</span>
                <select className="field !w-auto !py-1.5 serif !text-[15px]" value={value} onChange={(e) => set(e.target.value)}>
                  {mode === "era"
                    ? ERAS.map((o) => <option key={o.id} value={o.id}>{o.label} · {yearLabel(o.start)}–{yearLabel(o.end)}</option>)
                    : options.map((o) => <option key={o} value={o}>{centuryLabel(o)}</option>)}
                </select>
                <span className="ml-auto mono text-[10px] text-[#63808f]">{d.sub}</span>
              </div>

              <div className="h-[250px] border-b border-[#20313d]">
                <WorldMap events={d.list} year={d.mid} settings={{ ...settings, showGrid: true }} compact onSelect={onSelect} showControls={false} />
              </div>

              <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="mono text-[9px] tracking-widest text-[#63808f] mb-2">THREADS · {d.list.length} EVENTS</div>
                  <div className="space-y-1.5">
                    {d.cats.filter((x) => x.n).map((x) => (
                      <div key={x.cat} className="flex items-center gap-2 text-[11px]">
                        <span className="w-2 h-2 rounded-sm" style={{ background: CATEGORY_META[x.cat].color }} />
                        <span className="flex-1 text-[#a8c0cb]">{CATEGORY_META[x.cat].label}</span>
                        <div className="w-[60px] h-1.5 rounded bg-[#162630] overflow-hidden"><div className="h-full" style={{ width: `${(x.n / (d.cats[0]?.n || 1)) * 100}%`, background: CATEGORY_META[x.cat].color }} /></div>
                        <span className="mono text-[#dbe9ee] w-4 text-right">{x.n}</span>
                      </div>
                    ))}
                    {!d.list.length && <div className="text-[11px] text-[#63808f]">No events under the current filters.</div>}
                  </div>
                  <div className="mt-3 mono text-[9px] text-[#63808f]">REGIONS: {[...d.regions].map((r) => REGION_META[r]).join(", ") || "—"}</div>
                </div>
                <div className="min-w-0">
                  <div className="mono text-[9px] tracking-widest text-[#63808f] mb-2">EVENTS IN THIS {mode === "era" ? "ERA" : "CENTURY"}</div>
                  <div className="space-y-1 max-h-[170px] overflow-y-auto pr-1">
                    {d.list.slice(0, 60).map((e) => (
                      <button key={e.id} onClick={() => onSelect(e)} className="w-full flex items-center gap-2 text-left px-1.5 py-1 rounded hover:bg-[#162630]">
                        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: CATEGORY_META[e.category].color }} />
                        <span className="mono text-[10px] text-[#e8b464] w-[62px] shrink-0">{yearLabel(e.year)}</span>
                        <span className="text-[11px] truncate text-[#c3d6df]">{e.title}</span>
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 mono text-[9px] leading-relaxed text-[#63808f]">
                    POWERS: {d.empires.map((e) => e.name).join(", ") || "none on this plate"}<br />
                    ROUTES: {d.routes.map((r) => r.name).join(", ") || "none charted"}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
