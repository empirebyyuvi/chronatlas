import { useMemo, useState } from "react";
import type { HistoricalEvent } from "../types";
import { CATEGORY_META, REGION_META, yearLabel } from "../types";
import { briefToText, buildBrief } from "../lib/story";
import { cn } from "../utils/cn";

interface Props {
  event: HistoricalEvent;
  related: HistoricalEvent[];
  onClose: () => void;
  onSelect: (e: HistoricalEvent) => void;
  onDelete: (id: string) => void;
  toast: (msg: string) => void;
}

export default function EventDetail({ event, related, onClose, onSelect, onDelete, toast }: Props) {
  const brief = useMemo(() => buildBrief(event), [event]);
  const [tab, setTab] = useState<"brief" | "context">("brief");
  const cat = CATEGORY_META[event.category];

  const copy = async () => {
    const text = briefToText(event, brief);
    try {
      await navigator.clipboard.writeText(text);
      toast("Story brief copied to clipboard");
    } catch {
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      el.remove();
      toast("Story brief copied to clipboard");
    }
  };

  return (
    <aside className="w-full h-full flex flex-col bg-[#0c161e] border-l border-[#20313d] fade-in">
      <div className="px-4 pt-3 pb-2 border-b border-[#20313d] shrink-0">
        <div className="flex items-center justify-between mb-2">
          <span className="mono text-[9px] tracking-[0.24em] text-[#63808f]">EVENT DOSSIER / STORY BRIEF</span>
          <button className="btn btn-ghost !px-1.5 !py-0.5 !text-[15px]" onClick={onClose} title="Close panel">×</button>
        </div>
        <div className="flex items-center gap-2 flex-wrap mb-2">
          <span className="mono text-[10px] px-2 py-1 rounded border border-[#e8b464]/40 text-[#e8b464]">{yearLabel(event.year)}</span>
          <span className="text-[10px] px-2 py-1 rounded border" style={{ color: cat.color, borderColor: `${cat.color}55`, background: `${cat.color}12` }}>{cat.glyph} {cat.label}</span>
          {event.custom && <span className="mono text-[9px] px-2 py-1 rounded border border-[#5fd0c0]/50 text-[#5fd0c0]">YOUR EVENT</span>}
        </div>
        <h2 className="serif text-[23px] leading-[1.12] text-[#e7f1f4]">{event.title}</h2>
        <div className="mono text-[10px] text-[#7f98a7] mt-1.5">{event.place} · {REGION_META[event.region]}</div>
      </div>

      <div className="flex gap-1 px-3 py-2 border-b border-[#1a2a34] shrink-0">
        <button className={cn("btn flex-1", tab === "brief" && "active")} onClick={() => setTab("brief")}>✦ Story brief</button>
        <button className={cn("btn flex-1", tab === "context" && "active")} onClick={() => setTab("context")}>◈ Context</button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 text-[13px] leading-relaxed">
        {tab === "brief" ? (
          <div className="space-y-5">
            <section>
              <SectionLabel>Hook</SectionLabel>
              <p className="serif text-[19px] leading-snug text-[#f0c77e]">“{brief.hook}”</p>
            </section>

            <section>
              <SectionLabel>Logline</SectionLabel>
              <p className="text-[#c3d6df] text-[12px]">{brief.logline}</p>
            </section>

            <div className="card rounded-md p-3 border-l-2" style={{ borderLeftColor: cat.color }}>
              <SectionLabel>Narrative angle</SectionLabel>
              <p className="text-[12px] text-[#c3d6df]">{brief.angle}</p>
            </div>

            <section>
              <SectionLabel>Three-act outline</SectionLabel>
              <div className="space-y-3 mt-2">
                {brief.acts.map((a, i) => (
                  <div key={a.title} className="relative pl-6">
                    <div className="absolute left-0 top-0 w-4 h-4 rounded-full border border-[#3c5969] text-[9px] mono flex items-center justify-center text-[#8fa9b6]">{i + 1}</div>
                    {i < 2 && <div className="absolute left-[7px] top-4 bottom-[-12px] w-px bg-[#29414f]" />}
                    <div className="mono text-[10px] tracking-widest text-[#e8b464] mb-1">{a.title}</div>
                    <p className="text-[12px] text-[#b9cdd6]">{a.body}</p>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <SectionLabel>Visual ideas</SectionLabel>
              <ul className="space-y-2 mt-1">
                {brief.visuals.map((v, i) => (
                  <li key={i} className="flex gap-2 text-[12px] text-[#b9cdd6]">
                    <span className="mono text-[#5fd0c0] shrink-0">{String(i + 1).padStart(2, "0")}</span><span>{v}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <SectionLabel>Beats to keep</SectionLabel>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {brief.beats.map((b, i) => <span key={i} className="chip !cursor-default max-w-full">{b}</span>)}
              </div>
            </section>

            <section className="border-t border-[#1e303b] pt-3">
              <SectionLabel>Related in the atlas</SectionLabel>
              <div className="space-y-1 mt-1">
                {related.map((r) => (
                  <button key={r.id} onClick={() => onSelect(r)} className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[#162630] border border-transparent hover:border-[#29414f]">
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: CATEGORY_META[r.category].color }} />
                    <span className="mono text-[10px] text-[#e8b464] w-[70px] shrink-0">{yearLabel(r.year)}</span>
                    <span className="text-[11px] text-[#c3d6df] truncate">{r.title}</span>
                  </button>
                ))}
                {!related.length && <div className="text-[11px] text-[#63808f]">No nearby events under the current filters.</div>}
              </div>
            </section>
          </div>
        ) : (
          <div className="space-y-5">
            <section>
              <SectionLabel>What happened</SectionLabel>
              <p className="text-[#c3d6df]">{event.summary}</p>
            </section>
            <section>
              <SectionLabel>Central tension</SectionLabel>
              <p className="text-[#c3d6df]">{event.tension}</p>
            </section>
            <section>
              <SectionLabel>Who was there</SectionLabel>
              <p className="text-[#c3d6df]">{event.cast}</p>
            </section>
            <section>
              <SectionLabel>What outlasted it</SectionLabel>
              <p className="text-[#c3d6df]">{event.legacy}</p>
            </section>
            <section>
              <SectionLabel>Recurring image</SectionLabel>
              <p className="text-[#c3d6df]">{event.motif}</p>
            </section>
            <div className="card rounded-md p-3">
              <SectionLabel>Map coordinates</SectionLabel>
              <div className="mono text-[12px] text-[#5fd0c0]">
                {Math.abs(event.lat).toFixed(2)}° {event.lat >= 0 ? "N" : "S"} · {Math.abs(event.lon).toFixed(2)}° {event.lon >= 0 ? "E" : "W"}
              </div>
              <div className="text-[11px] text-[#63808f] mt-1">Equirectangular projection on an original stylised plate — approximate location, not a survey point.</div>
            </div>
            <div className="text-[11px] text-[#63808f] border-t border-[#1e303b] pt-3">
              Dates are conventional approximations of widely known public facts, rewritten for ChronAtlas. Verify against primary or scholarly sources before publishing.
            </div>
          </div>
        )}
      </div>

      <div className="p-3 border-t border-[#20313d] shrink-0 flex gap-2">
        <button className="btn active flex-1" onClick={copy}>⧉ Copy full brief</button>
        {event.custom && (
          <button className="btn !border-[#e8796f]/40 !text-[#e8796f]" onClick={() => onDelete(event.id)} title="Delete your event">Delete</button>
        )}
      </div>
    </aside>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="mono text-[9px] tracking-[0.22em] uppercase text-[#63808f] mb-1.5">{children}</div>;
}
