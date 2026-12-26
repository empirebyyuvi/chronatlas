import { useMemo, useState } from "react";
import type { Category, HistoricalEvent, Region } from "../types";
import { CATEGORY_META, CATEGORIES, ERAS, REGION_META, REGIONS, centuryOf, centuryLabel, yearLabel } from "../types";
import { cn } from "../utils/cn";

interface Props {
  events: HistoricalEvent[];
  totalEvents: number;
  onPickCentury: (century: number) => void;
  onSelect: (e: HistoricalEvent) => void;
}

function Panel({ title, sub, children, className }: { title: string; sub?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("card rounded-lg p-4", className)}>
      <div className="flex items-baseline justify-between mb-3 gap-3">
        <h3 className="serif text-[17px] text-[#dbe9ee]">{title}</h3>
        {sub && <span className="mono text-[9px] tracking-widest text-[#63808f] uppercase shrink-0">{sub}</span>}
      </div>
      {children}
    </div>
  );
}

export default function Charts({ events, totalEvents, onPickCentury, onSelect }: Props) {
  const [hoverCentury, setHoverCentury] = useState<number | null>(null);
  const data = useMemo(() => {
    const centuries: { c: number; total: number; byCat: Record<string, number> }[] = [];
    const m = new Map<number, Record<string, number>>();
    for (const e of events) {
      const c = centuryOf(e.year);
      const row = m.get(c) ?? {};
      row[e.category] = (row[e.category] ?? 0) + 1;
      m.set(c, row);
    }
    for (const [c, byCat] of m) centuries.push({ c, total: Object.values(byCat).reduce((a, b) => a + b, 0), byCat });
    centuries.sort((a, b) => a.c - b.c);
    const byCategory = CATEGORIES.map((c) => ({ c, n: events.filter((e) => e.category === c).length })).sort((a, b) => b.n - a.n);
    const byRegion = REGIONS.map((r) => ({ r, n: events.filter((e) => e.region === r).length })).sort((a, b) => b.n - a.n);
    const byEra = ERAS.map((era) => ({ ...era, n: events.filter((e) => e.year >= era.start && e.year < era.end).length }));
    const places = new Map<string, number>();
    for (const e of events) places.set(e.place, (places.get(e.place) ?? 0) + 1);
    const topPlaces = [...places.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    return { centuries, byCategory, byRegion, byEra, topPlaces, maxCentury: Math.max(1, ...centuries.map((c) => c.total)) };
  }, [events]);

  const ranked = [...data.centuries].sort((a, b) => b.total - a.total).slice(0, 6);
  const active = hoverCentury !== null ? data.centuries.find((d) => d.c === hoverCentury) : null;
  const catTotal = data.byCategory.reduce((a, b) => a + b.n, 0) || 1;

  // Donut geometry
  const R = 62, C = 2 * Math.PI * R;
  let offset = 0;
  const arcs = data.byCategory.map((d) => {
    const len = (d.n / catTotal) * C;
    const arc = { ...d, dash: `${len} ${C - len}`, off: -offset };
    offset += len;
    return arc;
  });

  return (
    <div className="h-full overflow-y-auto p-4 lg:p-5 fade-in">
      <div className="max-w-[1500px] mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
          <div>
            <div className="mono text-[10px] tracking-[0.25em] text-[#63808f] mb-1">INSIGHTS / CURRENT FILTER SELECTION</div>
            <h2 className="serif text-[30px] leading-none">What the record looks like</h2>
          </div>
          <div className="flex gap-2 mono text-[10px]">
            <div className="card rounded px-3 py-2"><div className="text-[#63808f]">IN SELECTION</div><div className="text-[18px] text-[#f0c77e]">{events.length}</div></div>
            <div className="card rounded px-3 py-2"><div className="text-[#63808f]">FULL CORPUS</div><div className="text-[18px] text-[#5fd0c0]">{totalEvents}</div></div>
            <div className="card rounded px-3 py-2"><div className="text-[#63808f]">CENTURIES ACTIVE</div><div className="text-[18px] text-[#c79bf0]">{data.centuries.length}</div></div>
            <div className="card rounded px-3 py-2"><div className="text-[#63808f]">DATE RANGE</div><div className="text-[13px] text-[#dbe9ee] pt-1">{events.length ? `${yearLabel(Math.min(...events.map(e => e.year)))} → ${yearLabel(Math.max(...events.map(e => e.year)))}` : "—"}</div></div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <Panel title="Events per century" sub="Stacked by category · click to scrub" className="xl:col-span-2">
            <svg viewBox="0 0 900 240" className="w-full h-[240px]" preserveAspectRatio="none">
              {[0, 1, 2, 3, 4].map((i) => (
                <g key={i}>
                  <line x1="0" y1={20 + i * 45} x2="900" y2={20 + i * 45} stroke="#243945" strokeWidth="1" />
                  <text x="2" y={16 + i * 45} fill="#557180" fontSize="9" className="mono">{Math.round(data.maxCentury * (1 - i / 4))}</text>
                </g>
              ))}
              {data.centuries.map((d) => {
                const x = 20 + ((d.c - (-3000)) / (2025 - (-3000))) * 870;
                const w = Math.max(5, (100 / 5025) * 870 - 1.5);
                let y = 200;
                return (
                  <g key={d.c} onMouseEnter={() => setHoverCentury(d.c)} onMouseLeave={() => setHoverCentury(null)} onClick={() => onPickCentury(d.c)} style={{ cursor: "pointer" }}>
                    <rect x={x - 2} y="12" width={w + 4} height="188" fill={hoverCentury === d.c ? "rgba(232,180,100,0.10)" : "transparent"} />
                    {CATEGORIES.map((cat) => {
                      const n = d.byCat[cat] ?? 0;
                      if (!n) return null;
                      const h = (n / data.maxCentury) * 180;
                      y -= h;
                      return <rect key={cat} x={x} y={y} width={w} height={h} fill={CATEGORY_META[cat].color} opacity={hoverCentury === null || hoverCentury === d.c ? 0.92 : 0.35} />;
                    })}
                    <title>{`${centuryLabel(d.c)} · ${d.total} events — click to jump`}</title>
                  </g>
                );
              })}
              <line x1="20" y1="200" x2="900" y2="200" stroke="#3c5969" />
              {[-3000, -2000, -1000, 0, 1000, 2000].map((y) => (
                <text key={y} x={20 + ((y + 3000) / 5025) * 870} y="222" fill="#63808f" fontSize="10" textAnchor="middle" className="mono">{y < 0 ? `${Math.abs(y)} BCE` : `${y} CE`}</text>
              ))}
            </svg>
            <div className="mt-1 flex items-center justify-between text-[11px] mono text-[#8fa9b6]">
              <span>{active ? `${centuryLabel(active.c)} · ${active.total} events` : "Hover a bar for detail. Click to move the time machine."}</span>
              <span className="text-[#63808f]">max {data.maxCentury}/century</span>
            </div>
          </Panel>

          <Panel title="Category mix" sub="Share of selection">
            <div className="flex items-center gap-4">
              <svg viewBox="0 0 160 160" className="w-[150px] h-[150px] shrink-0">
                <circle cx="80" cy="80" r={R} fill="none" stroke="#1c2c36" strokeWidth="20" />
                {arcs.map((a) => (
                  <circle key={a.c} cx="80" cy="80" r={R} fill="none" stroke={CATEGORY_META[a.c].color} strokeWidth="20"
                    strokeDasharray={a.dash} strokeDashoffset={a.off} transform="rotate(-90 80 80)" opacity="0.9">
                    <title>{`${CATEGORY_META[a.c].label}: ${a.n}`}</title>
                  </circle>
                ))}
                <text x="80" y="76" textAnchor="middle" fill="#e5eff3" fontSize="22" className="serif">{catTotal}</text>
                <text x="80" y="93" textAnchor="middle" fill="#63808f" fontSize="8" className="mono">EVENTS</text>
              </svg>
              <div className="flex-1 space-y-1.5 min-w-0">
                {data.byCategory.map((d) => (
                  <div key={d.c} className="flex items-center gap-2 text-[11px]">
                    <span className="w-2 h-2 rounded-sm shrink-0" style={{ background: CATEGORY_META[d.c].color }} />
                    <span className="truncate text-[#a8c0cb] flex-1">{CATEGORY_META[d.c].label}</span>
                    <span className="mono text-[#dbe9ee]">{d.n}</span>
                    <span className="mono text-[#5f7a89] w-9 text-right">{Math.round((d.n / catTotal) * 100)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </Panel>

          <Panel title="Where history happens" sub="Region · as tagged in this dataset">
            <div className="space-y-2.5">
              {data.byRegion.map((d) => (
                <div key={d.r} className="flex items-center gap-3 text-[11px]">
                  <span className="w-[86px] shrink-0 text-[#a8c0cb]">{REGION_META[d.r]}</span>
                  <div className="flex-1 h-2.5 rounded-sm bg-[#162630] overflow-hidden">
                    <div className="h-full rounded-sm" style={{ width: `${(d.n / (data.byRegion[0]?.n || 1)) * 100}%`, background: "linear-gradient(90deg,#2e7d86,#5fd0c0)" }} />
                  </div>
                  <span className="mono text-[#dbe9ee] w-6 text-right">{d.n}</span>
                </div>
              ))}
            </div>
            <div className="divider my-3" />
            <div className="mono text-[9px] tracking-widest text-[#63808f] mb-2">MOST-TAGGED PLACES</div>
            <div className="flex flex-wrap gap-1.5">
              {data.topPlaces.map(([p, n]) => <span key={p} className="chip !cursor-default">{p} <span className="text-[#e8b464] mono ml-1">{n}</span></span>)}
            </div>
          </Panel>

          <Panel title="Era distribution" sub="How the corpus is spread">
            <div className="flex items-end gap-2 h-[130px]">
              {data.byEra.map((e) => (
                <div key={e.id} className="flex-1 flex flex-col items-center justify-end h-full gap-1 group" title={`${e.label}: ${e.n} events`}>
                  <span className="mono text-[10px] text-[#a8c0cb]">{e.n}</span>
                  <div className="w-full rounded-t transition-all group-hover:opacity-100 opacity-80" style={{ height: `${Math.max(3, (e.n / Math.max(1, ...data.byEra.map(x => x.n))) * 100)}%`, background: `linear-gradient(180deg, ${e.color}, ${e.color}33)` }} />
                  <span className="mono text-[9px] text-[#63808f] text-center leading-tight">{e.label}</span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Busiest centuries" sub="Click a row to travel there">
            <div className="space-y-1">
              {ranked.map((d, i) => {
                const picks = events.filter((e) => centuryOf(e.year) === d.c).slice(0, 3);
                return (
                  <button key={d.c} className="w-full text-left group" onClick={() => onPickCentury(d.c)}>
                    <div className="flex items-center gap-2 py-1.5 border-b border-[#1a2a34] last:border-0 hover:bg-[#162630]/60 px-1 rounded">
                      <span className="mono text-[10px] text-[#63808f] w-4">{String(i + 1).padStart(2, "0")}</span>
                      <span className="serif text-[13px] text-[#dbe9ee] group-hover:text-[#f0c77e] w-[110px] shrink-0">{centuryLabel(d.c)}</span>
                      <span className="mono text-[10px] text-[#5fd0c0]">{d.total} evt</span>
                      <span className="text-[10px] text-[#63808f] truncate flex-1 text-right">{picks.map(p => p.title).join(" · ")}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </Panel>
        </div>

        <Panel title="Full filtered record" sub={`${events.length} entries · click for story brief`} className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-1.5 max-h-[300px] overflow-y-auto pr-1">
            {[...events].sort((a, b) => a.year - b.year).map((e) => (
              <button key={e.id} onClick={() => onSelect(e)} className="flex items-center gap-2 text-left px-2 py-1.5 rounded border border-[#1b2b35] hover:border-[#3c5969] hover:bg-[#162630]/60">
                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: CATEGORY_META[e.category as Category].color }} />
                <span className="mono text-[10px] text-[#e8b464] w-[68px] shrink-0">{yearLabel(e.year)}</span>
                <span className="text-[11px] truncate text-[#c3d6df] flex-1">{e.title}</span>
                <span className="mono text-[9px] text-[#5f7a89] shrink-0">{REGION_META[e.region as Region]}</span>
              </button>
            ))}
            {!events.length && <div className="text-[12px] text-[#7f98a7] col-span-full py-6 text-center">No events match your filters. Loosen the selection in the left rail.</div>}
          </div>
        </Panel>
      </div>
    </div>
  );
}
