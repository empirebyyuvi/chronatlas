import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Category, EraId, HistoricalEvent, Region, Settings } from "./types";
import { BUILTIN_EVENTS } from "./data/events";
import { CATEGORIES, DEFAULT_SETTINGS, ERAS, MAX_YEAR, MIN_YEAR, REGION_META, REGIONS, CATEGORY_META, clampYear, eraOf, yearLabel } from "./types";
import { clearPersisted, download, loadPersisted, makeExport, parseImport, savePersisted } from "./lib/storage";
import WorldMap from "./components/WorldMap";
import Timeline from "./components/Timeline";
import Sidebar from "./components/Sidebar";
import Charts from "./components/Charts";
import Compare from "./components/Compare";
import EventDetail from "./components/EventDetail";
import AddEventModal from "./components/AddEventModal";
import { cn } from "./utils/cn";

type Tab = "atlas" | "insights" | "compare";

const initial = loadPersisted();

export default function App() {
  const [settings, setSettings] = useState<Settings>(initial.settings);
  const [customEvents, setCustomEvents] = useState<HistoricalEvent[]>(initial.customEvents);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("atlas");
  const [playing, setPlaying] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showDataMenu, setShowDataMenu] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | undefined>(initial.savedAt);
  const [showHint, setShowHint] = useState(() => {
    try { return localStorage.getItem("chronatlas.hint.seen") !== "1"; } catch { return true; }
  });
  const fileRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const dataMenuRef = useRef<HTMLDivElement>(null);
  const speedRef = useRef(settings.speed);
  speedRef.current = settings.speed;
  const stateRef = useRef({ customEvents, settings });
  stateRef.current = { customEvents, settings };

  const notify = useCallback((msg: string) => setToast(msg), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const update = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);
  const setYear = useCallback((y: number) => setSettings((s) => ({ ...s, year: clampYear(y) })), []);

  const allEvents = useMemo(() => [...BUILTIN_EVENTS, ...customEvents], [customEvents]);

  const matches = useCallback((e: HistoricalEvent, q: string) => {
    if (!q) return true;
    const hay = [e.title, e.place, e.summary, e.hook, e.tension, e.cast, e.legacy, e.motif,
      CATEGORY_META[e.category].label, REGION_META[e.region], yearLabel(e.year), String(e.year)].join(" ").toLowerCase();
    return q.split(/\s+/).filter(Boolean).every((word) => hay.includes(word));
  }, []);

  const filtered = useMemo(
    () => allEvents.filter((e) =>
      settings.eras.includes(eraOf(e.year)) &&
      settings.categories.includes(e.category) &&
      settings.regions.includes(e.region) &&
      matches(e, query.trim().toLowerCase())),
    [allEvents, settings.eras, settings.categories, settings.regions, query, matches]
  );

  const windowEvents = useMemo(
    () => filtered.filter((e) => Math.abs(e.year - settings.year) <= settings.window),
    [filtered, settings.year, settings.window]
  );

  const selected = useMemo(() => allEvents.find((e) => e.id === selectedId) ?? null, [allEvents, selectedId]);
  const related = useMemo(
    () => selected ? filtered.filter((e) => e.id !== selected.id && (e.category === selected.category || e.region === selected.region) && Math.abs(e.year - selected.year) <= 250).slice(0, 6) : [],
    [selected, filtered]
  );
  const searchResults = useMemo(() => query.trim() ? filtered.slice(0, 7) : [], [query, filtered]);

  // Filter counts ignore their own dimension, so toggling one never hides the others' totals.
  const counts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = allEvents.filter((e) => matches(e, q));
    const cat = {} as Record<Category, number>;
    const region = {} as Record<Region, number>;
    const era = {} as Record<EraId, number>;
    for (const c of CATEGORIES) cat[c] = base.filter((e) => e.category === c && settings.eras.includes(eraOf(e.year)) && settings.regions.includes(e.region)).length;
    for (const r of REGIONS) region[r] = base.filter((e) => e.region === r && settings.eras.includes(eraOf(e.year)) && settings.categories.includes(e.category)).length;
    for (const er of ERAS) era[er.id] = base.filter((e) => er.start <= e.year && e.year < er.end && settings.categories.includes(e.category) && settings.regions.includes(e.region)).length;
    return { cat, region, era };
  }, [allEvents, query, settings.eras, settings.regions, settings.categories, matches]);

  // Playback loop, frame-rate independent.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    let carry = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      carry += dt * 22 * speedRef.current;
      const step = Math.floor(carry);
      if (step > 0) {
        carry -= step;
        setSettings((s) => ({ ...s, year: s.year + step > MAX_YEAR() ? MIN_YEAR() : s.year + step }));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  // Debounced persistence of custom events and settings.
  useEffect(() => {
    const t = setTimeout(() => setSavedAt(savePersisted({ customEvents, settings })), 350);
    return () => clearTimeout(t);
  }, [customEvents, settings]);

  // Continuous playback resets the debounce timer, so checkpoint every few seconds.
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setSavedAt(savePersisted(stateRef.current)), 4000);
    return () => clearInterval(id);
  }, [playing]);

  useEffect(() => {
    if (!showDataMenu) return;
    const onDown = (e: MouseEvent) => {
      if (dataMenuRef.current && !dataMenuRef.current.contains(e.target as Node)) setShowDataMenu(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [showDataMenu]);

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const el = ev.target as HTMLElement;
      if (el && ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName)) {
        if (ev.key === "Escape") (el as HTMLInputElement).blur();
        return;
      }
      if (ev.key === " ") { ev.preventDefault(); setPlaying((p) => !p); }
      else if (ev.key === "ArrowRight") { ev.preventDefault(); setYear(settings.year + (ev.shiftKey ? 100 : 10)); }
      else if (ev.key === "ArrowLeft") { ev.preventDefault(); setYear(settings.year - (ev.shiftKey ? 100 : 10)); }
      else if (ev.key === "/") { ev.preventDefault(); searchRef.current?.focus(); }
      else if (ev.key === "Escape") { setSelectedId(null); setShowAdd(false); setShowAbout(false); setShowDataMenu(false); setShowSidebar(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [settings.year, setYear]);

  const pickCentury = useCallback((c: number) => {
    setPlaying(false);
    setYear(c + 50);
    setTab("atlas");
  }, [setYear]);

  const selectEvent = useCallback((e: HistoricalEvent) => {
    setSelectedId(e.id);
    setShowSidebar(false);
    setSearchOpen(false);
  }, []);

  const addEvent = (e: HistoricalEvent) => {
    setCustomEvents((prev) => [...prev, e]);
    setShowAdd(false);
    setYear(e.year);
    setTab("atlas");
    setSelectedId(e.id);
    notify(`“${e.title}” added to your atlas`);
  };

  const deleteEvent = (id: string) => {
    setCustomEvents((prev) => prev.filter((e) => e.id !== id));
    setSelectedId(null);
    notify("Your event was removed");
  };

  const exportData = (full = false) => {
    const text = full
      ? JSON.stringify({ format: "chronatlas-corpus-v1", exportedAt: new Date().toISOString(), events: allEvents, settings }, null, 2)
      : makeExport(customEvents, settings);
    download(full ? "chronatlas-full-corpus.json" : "chronatlas-my-data.json", text);
    setShowDataMenu(false);
    notify(full ? `Exported ${allEvents.length} events as JSON` : "Your data & settings exported as JSON");
  };

  const importFile = async (file: File) => {
    const text = await file.text();
    const res = parseImport(text);
    if (res.error) { notify(res.error); return; }
    // Built-in ids are already bundled; importing a full corpus should not duplicate them.
    const incoming = res.events.filter((e) => !e.id.startsWith("builtin:"));
    const builtinsSkipped = res.events.length - incoming.length;
    if (!incoming.length) { notify("Built-in events are already in the atlas — nothing new to add"); setShowDataMenu(false); return; }
    setCustomEvents((prev) => {
      const map = new Map(prev.map((e) => [e.id, e]));
      for (const e of incoming) map.set(e.id, e);
      return [...map.values()];
    });
    if (res.settings) setSettings(res.settings);
    setPlaying(false);
    setShowDataMenu(false);
    notify(`Imported ${incoming.length} events${res.skipped + builtinsSkipped ? ` · ${res.skipped + builtinsSkipped} skipped` : ""}`);
  };

  const resetFilters = () => {
    update({ eras: DEFAULT_SETTINGS.eras, categories: DEFAULT_SETTINGS.categories, regions: DEFAULT_SETTINGS.regions });
    setQuery("");
    notify("Filters and search reset");
  };

  const clearMine = () => {
    if (!customEvents.length) { notify("No custom events to clear"); return; }
    setCustomEvents([]);
    setSelectedId(null);
    setShowDataMenu(false);
    notify("Your custom events were cleared");
  };

  const resetEverything = () => {
    clearPersisted();
    setSettings({ ...DEFAULT_SETTINGS });
    setCustomEvents([]);
    setQuery("");
    setPlaying(false);
    setSelectedId(null);
    setShowDataMenu(false);
    notify("Local data cleared — built-in corpus remains");
  };

  const activeEra = ERAS.find((e) => e.id === eraOf(settings.year));

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[#070d12]">
      {/* Header */}
      <header className="shrink-0 h-[57px] flex items-center gap-3 px-3 lg:px-4 border-b border-[#20313d] bg-[#0b151c] z-30">
        <button className="btn btn-ghost !px-2 lg:hidden" onClick={() => setShowSidebar(true)} title="Filters">☰</button>
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-md border border-[#e8b464]/45 flex items-center justify-center bg-[#e8b464]/[0.07]">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e8b464" strokeWidth="1.4">
              <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3.4" />
              <path d="M12 1v4M12 19v4M1 12h4M19 12h4M5 5l2.5 2.5M16.5 16.5 19 19M19 5l-2.5 2.5M7.5 16.5 5 19" />
              <circle cx="16" cy="8" r="1.3" fill="#5fd0c0" stroke="none" />
            </svg>
          </div>
          <div className="leading-none">
            <div className="serif text-[19px] tracking-[0.04em] text-[#e7f1f4]">Chron<span className="text-[#e8b464]">Atlas</span></div>
            <div className="mono text-[8px] tracking-[0.18em] text-[#63808f] mt-0.5 hidden sm:block">SCRUB CENTURIES · FIND THE STORY</div>
          </div>
        </div>

        <div className="relative flex-1 max-w-[420px] ml-2">
          <input
            ref={searchRef}
            className="field !py-1.5 !pl-8 !text-[12px]"
            placeholder="Search events, places, ideas…  ( / )"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSearchOpen(true); }}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 160)}
          />
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#63808f] text-[13px]">⌕</span>
          {query && (
            <button className="absolute right-2 top-1/2 -translate-y-1/2 text-[#63808f] hover:text-[#e8b464] text-[14px]" onClick={() => setQuery("")}>×</button>
          )}
          {searchOpen && query.trim() && (
            <div className="absolute top-[38px] left-0 w-full card rounded-md shadow-2xl shadow-black/60 z-50 overflow-hidden fade-in">
              <div className="mono text-[9px] tracking-widest text-[#63808f] px-3 py-2 border-b border-[#20313d]">{filtered.length} MATCHES · CLICK TO JUMP</div>
              <div className="max-h-[260px] overflow-y-auto">
                {searchResults.map((e) => (
                  <button key={e.id} onMouseDown={(ev) => ev.preventDefault()} onClick={() => { selectEvent(e); setYear(e.year); setTab("atlas"); }}
                    className="w-full text-left flex items-center gap-2 px-3 py-2 hover:bg-[#162630] border-b border-[#15242e]">
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: CATEGORY_META[e.category].color }} />
                    <span className="mono text-[10px] text-[#e8b464] w-[68px] shrink-0">{yearLabel(e.year)}</span>
                    <span className="text-[11px] text-[#c3d6df] truncate flex-1">{e.title}</span>
                    <span className="mono text-[9px] text-[#63808f]">{REGION_META[e.region]}</span>
                  </button>
                ))}
                {!searchResults.length && <div className="px-3 py-4 text-[11px] text-[#7f98a7]">No matches. Try a broader term or reset filters.</div>}
              </div>
            </div>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <button className="btn active hidden sm:inline-flex" onClick={() => setShowAdd(true)}>+ Add event</button>
          <div className="relative" ref={dataMenuRef}>
            <button className={cn("btn", showDataMenu && "active")} onClick={() => setShowDataMenu((v) => !v)}>⇅ Data <span className="mono text-[9px] opacity-70">▾</span></button>
            {showDataMenu && (
              <div className="absolute right-0 top-[36px] w-[250px] card rounded-md shadow-2xl shadow-black/60 z-50 py-1 fade-in">
                <div className="mono text-[9px] tracking-widest text-[#63808f] px-3 py-2">PORTABLE, NO ACCOUNT NEEDED</div>
                <button className="w-full text-left px-3 py-2 text-[12px] hover:bg-[#162630]" onClick={() => { setShowDataMenu(false); fileRef.current?.click(); }}>↑ Import JSON</button>
                <button className="w-full text-left px-3 py-2 text-[12px] hover:bg-[#162630]" onClick={() => exportData(false)}>↓ Export my events + settings</button>
                <button className="w-full text-left px-3 py-2 text-[12px] hover:bg-[#162630]" onClick={() => exportData(true)}>↓ Export full corpus ({allEvents.length})</button>
                <div className="divider my-1" />
                <button className="w-full text-left px-3 py-2 text-[12px] hover:bg-[#162630]" onClick={clearMine}>◇ Clear my {customEvents.length} events</button>
                <button className="w-full text-left px-3 py-2 text-[12px] text-[#e8796f] hover:bg-[#162630]" onClick={resetEverything}>⟲ Reset local data</button>
                <div className="mono text-[9px] text-[#5f7a89] px-3 py-2 border-t border-[#1a2a34]">Saved locally {savedAt ? new Date(savedAt).toLocaleTimeString() : "on change"}</div>
              </div>
            )}
          </div>
          <button className="btn btn-ghost !px-2" title="About this project" onClick={() => setShowAbout(true)}>?</button>
        </div>
        <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ""; }} />
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Desktop sidebar */}
        <aside className="hidden lg:block w-[266px] shrink-0"><Sidebar settings={settings} update={update} filtered={filtered} windowEvents={windowEvents} onSelect={selectEvent} onResetFilters={resetFilters} selectedId={selectedId} totalEvents={allEvents.length} counts={counts} /></aside>
        {/* Mobile sidebar */}
        {showSidebar && (
          <div className="fixed inset-0 z-40 lg:hidden" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowSidebar(false); }}>
            <div className="absolute inset-0 bg-black/60" />
            <div className="absolute left-0 top-0 bottom-0 w-[280px] max-w-[86vw] shadow-2xl"><Sidebar settings={settings} update={update} filtered={filtered} windowEvents={windowEvents} onSelect={selectEvent} onResetFilters={resetFilters} selectedId={selectedId} totalEvents={allEvents.length} counts={counts} /></div>
          </div>
        )}

        <main className="flex-1 min-w-0 flex flex-col">
          {/* Tabs */}
          <div className="shrink-0 h-[42px] flex items-center gap-1 px-3 border-b border-[#20313d] bg-[#0a131a]">
            {([
              ["atlas", "◉ Atlas & timeline"],
              ["insights", "▥ Insights"],
              ["compare", "⇄ Compare eras"],
            ] as const).map(([id, label]) => (
              <button key={id} className={cn("btn border-transparent !bg-transparent !rounded-none h-[41px] !px-3", tab === id && "active !bg-transparent !border-b-2 !border-[#e8b464] text-[#f0c77e]")} onClick={() => setTab(id)}>{label}</button>
            ))}
            <div className="ml-auto hidden md:flex items-center gap-3 mono text-[10px] text-[#63808f]">
              <span style={{ color: activeEra?.color }}>{activeEra?.label.toUpperCase()}</span>
              <span>{yearLabel(settings.year)}</span>
              <span className="text-[#5fd0c0]">{windowEvents.length} in window</span>
              <span className="hidden xl:inline">{customEvents.length} custom · {BUILTIN_EVENTS.length} built-in</span>
              <span className="hidden 2xl:inline">SPACE play · ← → scrub · / search</span>
            </div>
          </div>

          <div className="flex-1 min-h-0 flex">
            <div className="flex-1 min-w-0 flex flex-col">
              <div className="flex-1 min-h-0 overflow-hidden relative">
                {tab === "atlas" && (
                  <WorldMap events={windowEvents} year={settings.year} settings={settings} selectedId={selectedId} onSelect={selectEvent} />
                )}
                {tab === "insights" && (
                  <Charts events={filtered} totalEvents={allEvents.length} onPickCentury={pickCentury} onSelect={selectEvent} />
                )}
                {tab === "compare" && (
                  <Compare events={filtered} settings={settings} onSelect={selectEvent} onPickCentury={pickCentury} />
                )}
                {tab === "atlas" && !windowEvents.length && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="card rounded-lg px-5 py-3 text-center max-w-[320px]">
                      <div className="serif text-[17px] text-[#e7f1f4]">Nothing in this window</div>
                      <div className="text-[11px] text-[#8fa9b6] mt-1 leading-relaxed">Press <span className="mono text-[#e8b464]">Play</span>, widen the focus window, or clear a filter in the left rail.</div>
                    </div>
                  </div>
                )}
                {tab === "atlas" && showHint && (
                  <div className="absolute bottom-14 right-5 z-20 w-[248px] card rounded-lg p-3 shadow-xl shadow-black/50 fade-in hidden sm:block">
                    <div className="flex items-start justify-between gap-2">
                      <div className="mono text-[9px] tracking-[0.2em] text-[#e8b464]">QUICK START</div>
                      <button className="text-[#63808f] hover:text-[#e8b464] text-[14px] leading-none" onClick={() => { setShowHint(false); try { localStorage.setItem("chronatlas.hint.seen", "1"); } catch { /* ignore */ } }}>×</button>
                    </div>
                    <ol className="mt-2 space-y-1.5 text-[11px] text-[#b9cdd6] leading-snug">
                      <li><span className="mono text-[#5fd0c0]">01</span> Scrub or press Play on the timeline.</li>
                      <li><span className="mono text-[#5fd0c0]">02</span> Watch powers &amp; trade routes appear with the year.</li>
                      <li><span className="mono text-[#5fd0c0]">03</span> Click any dot for a creator-ready story brief.</li>
                    </ol>
                  </div>
                )}
              </div>
              {tab === "atlas" && (
                <Timeline settings={settings} setYear={setYear} setWindow={(w) => update({ window: w })} setSpeed={(s) => update({ speed: s })}
                  playing={playing} setPlaying={setPlaying} events={filtered} onPickCentury={pickCentury} />
              )}
            </div>

            {/* Detail rail: static on wide screens, overlay on smaller ones */}
            {selected && (
              <div className="fixed right-0 top-[57px] bottom-0 z-40 w-[min(380px,100vw)] shadow-2xl shadow-black/60 xl:static xl:z-auto xl:w-[350px] xl:shrink-0 xl:shadow-none">
                <EventDetail event={selected} related={related} onClose={() => setSelectedId(null)} onSelect={selectEvent} onDelete={deleteEvent} toast={notify} />
              </div>
            )}
          </div>
        </main>
      </div>

      {showAdd && <AddEventModal onAdd={addEvent} onClose={() => setShowAdd(false)} suggestedYear={settings.year} />}

      {showAbout && (
        <div className="fixed inset-0 z-50 bg-[#040a0e]/80 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowAbout(false); }}>
          <div className="card rounded-lg w-full max-w-[620px] my-8 p-6 shadow-2xl fade-in">
            <div className="flex justify-between items-start mb-4">
              <div><div className="mono text-[9px] tracking-[0.24em] text-[#63808f]">ABOUT THE PROJECT</div><h2 className="serif text-[26px]">A story engine disguised as an atlas</h2></div>
              <button className="btn btn-ghost !text-[18px]" onClick={() => setShowAbout(false)}>×</button>
            </div>
            <div className="space-y-3 text-[13px] leading-relaxed text-[#b9cdd6]">
              <p>ChronAtlas is an open-source, offline-first history dashboard. Scrub from 3000 BCE to the present and watch powers, trade routes, inventions and story-worthy moments appear together on an original stylised map and a density timeline.</p>
              <p>The unique hook: click any event to get a <span className="text-[#f0c77e]">creator-ready story brief</span> — a hook, a three-act outline, visual directions, and beats to keep. Your additions get the same treatment automatically.</p>
              <p className="text-[#7f98a7]">Built with React, Vite, Tailwind CSS and SVG only. No APIs, no keys, no accounts, no map tiles, no copyrighted text. Your events and settings live in this browser's localStorage; export JSON to move them.</p>
              <div className="divider my-4" />
              <div className="mono text-[10px] tracking-widest text-[#63808f] mb-2">SHORTCUTS</div>
              <div className="grid grid-cols-2 gap-2 text-[12px]">
                <span><kbd className="chip">SPACE</kbd> play / pause</span>
                <span><kbd className="chip">← →</kbd> scrub 10 years</span>
                <span><kbd className="chip">SHIFT ← →</kbd> scrub 100 years</span>
                <span><kbd className="chip">/</kbd> focus search</span>
              </div>
              <div className="divider my-4" />
              <p className="text-[11px] text-[#7f98a7]">Data-accuracy disclaimer: entries are conventional, rounded dates for well-known public historical facts, described in original wording for storytelling. Empires, routes and the map itself are deliberately simplified illustrations. They are not scholarly sources — verify dates and context before publishing anything built from a brief.</p>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] card rounded-md px-4 py-2.5 text-[12px] text-[#e5eff3] shadow-2xl shadow-black/60 border-[#e8b464]/40 max-w-[90vw] text-center">
          <span className="text-[#e8b464] mono mr-2">◆</span>{toast}
        </div>
      )}
    </div>
  );
}
