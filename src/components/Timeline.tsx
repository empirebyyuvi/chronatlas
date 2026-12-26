import { useMemo } from "react";
import type { HistoricalEvent, Settings } from "../types";
import { CATEGORY_META, ERAS, MAX_YEAR, MIN_YEAR, centuryLabel, centuryOf, eraOf, yearLabel } from "../types";
import { cn } from "../utils/cn";

interface Props {
  settings: Settings;
  setYear: (y: number) => void;
  setWindow: (w: number) => void;
  setSpeed: (s: number) => void;
  playing: boolean;
  setPlaying: (p: boolean) => void;
  events: HistoricalEvent[];
  onPickCentury: (century: number) => void;
}

const SPAN = MAX_YEAR() - MIN_YEAR();
const pct = (y: number) => ((y - MIN_YEAR()) / SPAN) * 100;

function PlayIcon({ playing }: { playing: boolean }) {
  return playing ? (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><rect x="2" y="1.5" width="3" height="9" rx="1" /><rect x="7" y="1.5" width="3" height="9" rx="1" /></svg>
  ) : (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><path d="M2.5 1.5 10 6l-7.5 4.5z" /></svg>
  );
}

export default function Timeline({ settings, setYear, setWindow, setSpeed, playing, setPlaying, events, onPickCentury }: Props) {
  const { year, window: focus, speed } = settings;
  const era = ERAS.find((e) => e.id === eraOf(year));

  const buckets = useMemo(() => {
    const first = Math.floor(MIN_YEAR() / 100);
    const last = Math.floor(MAX_YEAR() / 100);
    const counts = new Map<number, Map<string, number>>();
    for (let c = first; c <= last; c++) counts.set(c * 100, new Map());
    for (const e of events) {
      const c = centuryOf(e.year);
      const m = counts.get(c);
      if (m) m.set(e.category, (m.get(e.category) ?? 0) + 1);
    }
    const max = Math.max(1, ...[...counts.values()].map((m) => [...m.values()].reduce((a, b) => a + b, 0)));
    return { counts, max, first, last };
  }, [events]);

  const inWindow = events.filter((e) => Math.abs(e.year - year) <= focus).length;
  const speedLabel = speed === 0.5 ? "0.5×" : `${speed}×`;

  return (
    <div className="shrink-0 border-t border-[#20313d] bg-[#0b151c] px-4 pt-3 pb-2.5 select-none">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mb-2.5">
        <div className="flex items-center gap-3">
          <div className="mono text-[9px] tracking-[0.22em] text-[#63808f] leading-tight">TIME<br />MACHINE</div>
          <div className="serif text-[26px] leading-none text-[#f0c77e] tabular-nums w-[128px]">{yearLabel(year)}</div>
          <span className="mono text-[10px] px-2 py-1 rounded border" style={{ color: era?.color, borderColor: `${era?.color}55` }}>{era?.label}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button className="btn !px-2" title="Back 100 years" onClick={() => setYear(Math.max(MIN_YEAR(), year - 100))}>↤</button>
          <button
            className={cn("btn !px-3 !py-1.5", playing && "active")}
            onClick={() => setPlaying(!playing)}
            title={playing ? "Pause" : "Play through the centuries"}
          >
            <PlayIcon playing={playing} /> {playing ? "Pause" : "Play"}
          </button>
          <button className="btn !px-2" title="Forward 100 years" onClick={() => setYear(Math.min(MAX_YEAR(), year + 100))}>↦</button>
          <button className="btn btn-ghost !px-2" title="Back to start" onClick={() => { setPlaying(false); setYear(MIN_YEAR()); }}>⟲</button>
        </div>

        <label className="flex items-center gap-2 text-[11px] text-[#8fa9b6]">
          Speed
          <select className="field !py-1 !w-[72px] !text-[11px]" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
            {[0.5, 1, 2, 5, 10].map((s) => <option key={s} value={s}>{s === 0.5 ? "0.5×" : `${s}×`}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-[11px] text-[#8fa9b6]">
          Focus ±
          <select className="field !py-1 !w-[78px] !text-[11px]" value={focus} onChange={(e) => setWindow(Number(e.target.value))}>
            {[25, 50, 100, 200, 400].map((w) => <option key={w} value={w}>{w} yr</option>)}
          </select>
        </label>
        <div className="ml-auto mono text-[10px] text-[#7f98a7]">
          <span className="text-[#e8b464]">{inWindow}</span> events in focus · {speedLabel} ≈ {Math.round(22 * speed)} yr/s
        </div>
      </div>

      {/* Density histogram + era bands */}
      <div className="relative">
        <svg viewBox="0 0 1000 66" preserveAspectRatio="none" className="w-full h-[62px] block">
          <line x1="0" y1="62" x2="1000" y2="62" stroke="#29414f" strokeWidth="1" />
          <rect x={pct(year - focus) / 100 * 1000} y="0" width={(2 * focus / SPAN) * 1000} height="62" fill="rgba(232,180,100,0.10)" stroke="rgba(232,180,100,0.35)" strokeWidth="1" />
          {[...buckets.counts.entries()].map(([century, byCat]) => {
            const total = [...byCat.values()].reduce((a, b) => a + b, 0);
            const x = ((century - MIN_YEAR()) / SPAN) * 1000;
            const w = (100 / SPAN) * 1000 - 0.7;
            let y = 62;
            return (
              <g key={century} className="cursor-pointer" onClick={() => onPickCentury(century)}>
                <rect x={x} y="0" width={w} height="62" fill="transparent" />
                {[...byCat.entries()].map(([cat, n]) => {
                  const h = (n / buckets.max) * 52;
                  y -= h;
                  return <rect key={cat} x={x} y={y} width={w} height={h} fill={CATEGORY_META[cat as keyof typeof CATEGORY_META].color} opacity={century === centuryOf(year) ? 1 : 0.68} />;
                })}
                <title>{`${centuryLabel(century)} · ${total} events — click to jump`}</title>
              </g>
            );
          })}
          <line x1={pct(year) / 100 * 1000} y1="0" x2={pct(year) / 100 * 1000} y2="62" stroke="#f0c77e" strokeWidth="1.4" />
        </svg>
        <input
          type="range" min={MIN_YEAR()} max={MAX_YEAR()} step="1" value={year}
          onChange={(e) => { setPlaying(false); setYear(Number(e.target.value)); }}
          className="scrub absolute -bottom-[3px] left-0 w-full z-10"
          aria-label="Scrub through history"
        />
      </div>

      <div className="flex w-full mt-0.5">
        {ERAS.map((e) => (
          <div
            key={e.id} className="text-[9px] mono truncate text-center border-t transition-opacity"
            style={{ width: `${((e.end - e.start) / SPAN) * 100}%`, borderColor: `${e.color}88`, color: eraOf(year) === e.id ? e.color : "#5f7a89", opacity: eraOf(year) === e.id ? 1 : 0.65 }}
            title={`${e.label}: ${yearLabel(e.start)} – ${yearLabel(e.end)}`}
          >
            {e.label}
          </div>
        ))}
      </div>
      <div className="flex justify-between mono text-[9px] text-[#4f6b7a] -mt-0.5">
        <span>3000 BCE</span><span>2000 BCE</span><span>1000 BCE</span><span>1 CE</span><span>1000 CE</span><span>2000 CE</span>
      </div>
    </div>
  );
}
