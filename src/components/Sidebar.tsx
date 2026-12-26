import type { Category, EraId, HistoricalEvent, Region, Settings } from "../types";
import { CATEGORY_META, CATEGORIES, ERAS, REGION_META, REGIONS, yearLabel } from "../types";
import { cn } from "../utils/cn";

interface Props {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  filtered: HistoricalEvent[];
  windowEvents: HistoricalEvent[];
  onSelect: (e: HistoricalEvent) => void;
  onResetFilters: () => void;
  selectedId?: string | null;
  totalEvents: number;
  counts: { cat: Record<Category, number>; region: Record<Region, number>; era: Record<EraId, number> };
}

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="px-3 py-3 border-b border-[#1a2a34]">
      <div className="flex items-center justify-between mb-2">
        <div className="mono text-[9px] tracking-[0.22em] text-[#63808f]">{title}</div>
        {action}
      </div>
      {children}
    </div>
  );
}

export default function Sidebar({ settings, update, filtered, windowEvents, onSelect, onResetFilters, selectedId, totalEvents, counts }: Props) {
  const toggle = <T extends string>(key: "eras" | "categories" | "regions", value: T) => {
    const current = settings[key] as unknown as T[];
    const next = current.includes(value) ? current.filter((x) => x !== value) : [...current, value];
    update({ [key]: next } as unknown as Partial<Settings>);
  };
  const sorted = [...windowEvents].sort((a, b) => a.year - b.year);

  return (
    <div className="h-full overflow-y-auto bg-[#0c161e] border-r border-[#20313d]">
      <Section title="FILTERS" action={<button className="mono text-[9px] text-[#e8b464] hover:underline" onClick={onResetFilters}>RESET</button>}>
        <div className="mono text-[10px] text-[#7f98a7] mb-2"><span className="text-[#5fd0c0] text-[15px]">{filtered.length}</span> / {totalEvents} events match your filters</div>
        <div className="space-y-1">
          <div className="mono text-[9px] text-[#63808f] mb-1">ERA · {settings.eras.length}/7</div>
          <div className="flex flex-wrap gap-1">
            {ERAS.map((era) => {
              const on = settings.eras.includes(era.id);
              return (
                <button
                  key={era.id}
                  className={cn("chip", on && "on")}
                  style={on ? { background: era.color, borderColor: era.color } : undefined}
                  onClick={() => toggle<EraId>("eras", era.id)}
                  title={`${yearLabel(era.start)} – ${yearLabel(era.end)}`}
                >{era.label}</button>
              );
            })}
          </div>
        </div>
      </Section>

      <Section title="CATEGORY" action={<span className="mono text-[9px] text-[#63808f]">{settings.categories.length}/8</span>}>
        <div className="space-y-0.5">
          {CATEGORIES.map((cat) => {
            const on = settings.categories.includes(cat);
            const meta = CATEGORY_META[cat as Category];
            return (
              <button key={cat} onClick={() => toggle<Category>("categories", cat)} className={cn("w-full flex items-center gap-2 px-1.5 py-1 rounded text-left hover:bg-[#162630]", !on && "opacity-40")} title={meta.desc}>
                <span className="w-3 h-3 rounded-sm border flex items-center justify-center shrink-0" style={{ borderColor: meta.color, background: on ? meta.color : "transparent" }}>
                  {on && <span className="text-[9px] text-[#08131a] leading-none">✓</span>}
                </span>
                <span className="text-[11px] text-[#c3d6df] flex-1 truncate">{meta.label}</span>
                <span className="mono text-[10px] text-[#63808f]">{counts.cat[cat]}</span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="REGION" action={<span className="mono text-[9px] text-[#63808f]">{settings.regions.length}/7</span>}>
        <div className="flex flex-wrap gap-1">
          {REGIONS.map((r) => {
            const on = settings.regions.includes(r);
            return (
              <button key={r} className={cn("chip", on && "on")} style={on ? { background: "#5fd0c0", borderColor: "#5fd0c0" } : undefined} onClick={() => toggle<Region>("regions", r)}>
                {REGION_META[r]} <span className="mono opacity-70">{counts.region[r]}</span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="MAP LAYERS">
        <div className="space-y-1">
          {([
            ["showEmpires", "Empires & powers", "◆"],
            ["showRoutes", "Trade routes", "⇄"],
            ["showGrid", "Graticule & grid", "▦"],
          ] as const).map(([key, label, glyph]) => (
            <button key={key} className="w-full flex items-center gap-2 px-1.5 py-1.5 text-[11px] rounded hover:bg-[#162630]" onClick={() => update({ [key]: !settings[key] })}>
              <span className="text-[#7fc8f5] w-4">{glyph}</span>
              <span className="flex-1 text-left text-[#c3d6df]">{label}</span>
              <span className={cn("w-7 h-3.5 rounded-full border relative transition-colors", settings[key] ? "bg-[#e8b464]/25 border-[#e8b464]/60" : "bg-[#162630] border-[#2e4552]")}>
                <span className={cn("absolute top-[2px] w-2 h-2 rounded-full transition-all", settings[key] ? "left-[16px] bg-[#e8b464]" : "left-[2px] bg-[#5f7a89]")} />
              </span>
            </button>
          ))}
        </div>
      </Section>

      <Section title={`IN THIS WINDOW · ${sorted.length}`} action={<span className="mono text-[9px] text-[#63808f]">±{settings.window}y</span>}>
        <div className="space-y-1">
          {sorted.map((e) => (
            <button
              key={e.id}
              onClick={() => onSelect(e)}
              className={cn("w-full text-left flex items-start gap-2 px-2 py-1.5 rounded border border-transparent hover:border-[#29414f] hover:bg-[#162630]", selectedId === e.id && "border-[#e8b464]/40 bg-[#e8b464]/[0.07]")}
            >
              <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ background: CATEGORY_META[e.category].color }} />
              <span className="mono text-[9px] text-[#e8b464] w-[62px] shrink-0 pt-0.5">{yearLabel(e.year)}</span>
              <span className="text-[11px] text-[#c3d6df] leading-snug flex-1">{e.title}</span>
            </button>
          ))}
          {!sorted.length && <div className="text-[11px] text-[#63808f] py-3 leading-relaxed">Nothing here. Scrub the timeline, widen the focus window, or clear a filter.</div>}
        </div>
      </Section>

      <div className="px-3 py-4 text-[10px] leading-relaxed text-[#5f7a89]">
        Dates are conventional approximations of widely known public facts, rewritten for this project. The map is a hand-drawn stylised plate, not a survey. Verify before publishing.
      </div>
    </div>
  );
}
