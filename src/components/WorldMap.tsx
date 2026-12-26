import { useMemo, useState } from "react";
import type { HistoricalEvent, Settings } from "../types";
import { CATEGORY_META, ERAS, eraOf, polygonPath, project, yearLabel } from "../types";
import { EMPIRES, LANDMASSES, TRADE_ROUTES } from "../data/world";
import { cn } from "../utils/cn";

interface Props {
  events: HistoricalEvent[];
  year: number;
  settings: Settings;
  selectedId?: string | null;
  onSelect?: (event: HistoricalEvent) => void;
  dimIds?: Set<string> | null;
  compact?: boolean;
  showControls?: boolean;
}

/** Split a polyline where it crosses the antimeridian so it wraps cleanly. */
function routePath(points: [number, number][]): string {
  const parts: string[] = [];
  let current = "";
  for (let i = 0; i < points.length; i++) {
    const [lon, lat] = points[i];
    const [x, y] = project(lon, lat);
    if (i === 0) { current = `M${x.toFixed(1)},${y.toFixed(1)}`; continue; }
    const [prevLon, prevLat] = points[i - 1];
    if (Math.abs(lon - prevLon) > 180) {
      const dir = prevLon > 0 ? 1 : -1;
      const toEdge = dir > 0 ? 180 - prevLon : 180 + prevLon;
      const fromEdge = dir > 0 ? lon + 180 : 180 - lon;
      const t = toEdge / (toEdge + fromEdge || 1);
      const crossLat = prevLat + (lat - prevLat) * Math.min(1, Math.max(0, t));
      const [, ey] = project(dir * 180, crossLat);
      current += ` L${dir > 0 ? 1000 : 0},${ey.toFixed(1)}`;
      parts.push(current);
      const [, sy] = project(-dir * 180, crossLat);
      current = `M${dir > 0 ? 0 : 1000},${sy.toFixed(1)}`;
    }
    current += ` L${x.toFixed(1)},${y.toFixed(1)}`;
  }
  if (current) parts.push(current);
  return parts.join(" ");
}

export default function WorldMap({ events, year, settings, selectedId, onSelect, dimIds, compact = false, showControls = true }: Props) {
  const [hover, setHover] = useState<HistoricalEvent | null>(null);
  const [showLabels, setShowLabels] = useState(true);

  const activeEmpires = useMemo(
    () => EMPIRES.filter((e) => year >= e.start && year <= e.end),
    [year]
  );
  const activeRoutes = useMemo(
    () => TRADE_ROUTES.filter((r) => year >= r.start && year <= r.end),
    [year]
  );

  const positioned = useMemo(() => {
    const seen = new Map<string, number>();
    return events.map((e) => {
      const [x, y] = project(e.lon, e.lat);
      const key = `${x.toFixed(0)}-${y.toFixed(0)}`;
      const n = seen.get(key) ?? 0;
      seen.set(key, n + 1);
      const angle = n * 2.4;
      const offset = n === 0 ? 0 : 4 + n * 2.1;
      return { event: e, x: x + Math.cos(angle) * offset, y: y + Math.sin(angle) * offset };
    });
  }, [events]);

  const era = ERAS.find((e) => e.id === eraOf(year));

  return (
    <div className="relative h-full w-full overflow-hidden map-frame">
      {settings.showGrid && <div className="absolute inset-0 subtle-grid opacity-60 pointer-events-none" />}
      <div className="absolute inset-0 pointer-events-none" style={{ boxShadow: "inset 0 0 90px 30px rgba(5,10,14,.65)" }} />

      <svg viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid meet" className="absolute inset-0 h-full w-full">
        <defs>
          <filter id="landGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <radialGradient id="ocean"><stop offset="0%" stopColor="#122630" /><stop offset="100%" stopColor="#091319" /></radialGradient>
        </defs>
        <rect x="0" y="0" width="1000" height="500" fill="url(#ocean)" />

        {settings.showGrid && (
          <g>
            {[-60, -30, 0, 30, 60].map((lat) => {
              const [, y] = project(0, lat);
              return <line key={`lat${lat}`} x1="0" y1={y} x2="1000" y2={y} className={lat === 0 ? "graticule-equator" : "graticule"} />;
            })}
            {[-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map((lon) => {
              const [x] = project(lon, 0);
              return <line key={`lon${lon}`} x1={x} y1="0" x2={x} y2="500" className="graticule" />;
            })}
            {[-60, -30, 0, 30, 60].map((lat) => (
              <text key={`t${lat}`} x="4" y={project(0, lat)[1] - 3} fill="#3d5c6b" fontSize="8" className="mono">
                {lat === 0 ? "EQ" : `${Math.abs(lat)}°${lat > 0 ? "N" : "S"}`}
              </text>
            ))}
          </g>
        )}

        <g filter="url(#landGlow)">
          {LANDMASSES.map((l) => <path key={l.id} d={polygonPath(l.points)} className="land" />)}
        </g>

        {settings.showEmpires && (
          <g>
            {activeEmpires.map((emp) => (
              <g key={emp.id}>
                <path d={polygonPath(emp.polygon)} className="empire-shape" fill="rgba(232,180,100,0.085)" stroke={emp.color} opacity="0.9" />
                {!compact && showLabels && (
                  <text
                    x={project(...emp.center)[0]} y={project(...emp.center)[1]}
                    fill="#e8b464" fontSize="9" textAnchor="middle" opacity="0.75"
                    className="mono" style={{ letterSpacing: "0.12em", paintOrder: "stroke", stroke: "#0a141b", strokeWidth: 3 }}
                  >
                    {emp.name.toUpperCase()}
                  </text>
                )}
              </g>
            ))}
          </g>
        )}

        {settings.showRoutes && (
          <g>
            {activeRoutes.map((r, i) => (
              <path key={r.id} d={routePath(r.points)} className="route-line" stroke={i % 3 === 0 ? "#5fd0c0" : i % 3 === 1 ? "#7fc8f5" : "#a7d18b"}>
                <title>{r.name} · {r.note}</title>
              </path>
            ))}
          </g>
        )}

        {positioned.map(({ event, x, y }) => {
          const color = CATEGORY_META[event.category].color;
          const selected = selectedId === event.id;
          const dim = dimIds?.size ? !dimIds.has(event.id) : false;
          return (
            <g
              key={event.id}
              transform={`translate(${x},${y})`}
              style={{ cursor: onSelect ? "pointer" : "default", opacity: dim ? 0.18 : 1 }}
              onMouseEnter={() => setHover(event)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onSelect?.(event)}
            >
              <g className="marker-pulse" style={{ transformOrigin: "0px 0px" }}>
                {(selected || hover?.id === event.id) && <circle r="13" fill={color} opacity="0.16" className="marker-halo" />}
                <circle r={compact ? 4 : 6} fill="#08131a" stroke={color} strokeWidth={selected ? 2.6 : 1.7} />
                <circle r={compact ? 1.7 : 2.4} fill={color} />
                {selected && <circle r="10.5" fill="none" stroke={color} strokeWidth="0.9" strokeDasharray="2 3" opacity="0.9" />}
              </g>
            </g>
          );
        })}

        {!compact && (
          <g opacity="0.4">
            <line x1="990" y1="20" x2="990" y2="60" stroke="#5c7d8c" strokeWidth="1" />
            <path d="M990,14 l4,9 l-4,-2 l-4,2 z" fill="#8fb0be" />
            <text x="990" y="72" textAnchor="middle" fill="#8fb0be" fontSize="9" className="mono">N</text>
          </g>
        )}
      </svg>

      {/* Overlays */}
      {!compact && (
        <div className="absolute left-4 top-4 pointer-events-none select-none">
          <div className="mono text-[10px] tracking-[0.25em] text-[#6f93a4]">CHRONATLAS / MERCATOR-STYLE PLATE</div>
          <div className="serif text-[clamp(28px,4vw,58px)] leading-none text-[#dce8ed]/10 font-bold">{yearLabel(year)}</div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="rounded border px-2 py-0.5 mono" style={{ borderColor: `${era?.color}55`, color: era?.color }}>{era?.label} era</span>
            <span className="text-[#7f98a7]">{events.length} events in focus</span>
          </div>
        </div>
      )}

      {!compact && activeEmpires.length > 0 && settings.showEmpires && (
        <div className="absolute right-4 top-4 max-w-[220px] text-right pointer-events-none">
          <div className="mono text-[9px] tracking-[0.22em] text-[#7f98a7] mb-1">POWERS ON THE MAP</div>
          <div className="flex flex-wrap justify-end gap-1">
            {activeEmpires.map((e) => <span key={e.id} className="text-[10px] text-[#e8b464]/85 border border-[#e8b464]/25 rounded px-1.5 py-0.5 bg-[#0c1720]/70">{e.name}</span>)}
          </div>
        </div>
      )}

      {!compact && (
        <div className="absolute bottom-3 left-4 flex flex-wrap gap-x-3 gap-y-1 max-w-[70%]">
          {Object.entries(CATEGORY_META).map(([k, v]) => (
            <span key={k} className="flex items-center gap-1.5 text-[10px] text-[#8fa9b6]">
              <span className="inline-block w-2 h-2 rounded-full" style={{ background: v.color, boxShadow: `0 0 8px ${v.color}66` }} />
              {v.label}
            </span>
          ))}
        </div>
      )}

      {!compact && showControls && (
        <div className="absolute bottom-3 right-4 flex gap-1.5">
          <button className={cn("btn !text-[10px] !px-2 !py-1", showLabels && "active")} onClick={() => setShowLabels((v) => !v)}>Labels</button>
        </div>
      )}

      {hover && !compact && (
        <div
          className="absolute z-20 pointer-events-none w-[230px] card rounded-md p-2.5 shadow-xl shadow-black/50 fade-in"
          style={{
            left: `clamp(8px, ${(project(hover.lon, hover.lat)[0] / 1000) * 100}%, calc(100% - 240px))`,
            top: `clamp(8px, ${(project(hover.lon, hover.lat)[1] / 500) * 100 + 4}%, calc(100% - 110px))`,
          }}
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full" style={{ background: CATEGORY_META[hover.category].color }} />
            <span className="mono text-[10px] text-[#e8b464]">{yearLabel(hover.year)}</span>
          </div>
          <div className="serif text-[14px] leading-tight text-[#e5eff3]">{hover.title}</div>
          <div className="text-[11px] text-[#8fa9b6] mt-1 line-clamp-2">{hover.summary}</div>
          <div className="mono text-[9px] text-[#5c7482] mt-1.5">CLICK FOR STORY BRIEF ↗</div>
        </div>
      )}
    </div>
  );
}
