import type { Category, HistoricalEvent } from "../types";
import { CATEGORY_META, yearLabel } from "../types";

export interface StoryBrief {
  hook: string;
  logline: string;
  acts: { title: string; body: string }[];
  visuals: string[];
  beats: string[];
  angle: string;
}

const ANGLES: Record<Category, string> = {
  empire: "Institutional thriller — follow the paperwork, not just the palace.",
  invention: "Maker's journey — a stubborn practical problem and the person who could not leave it alone.",
  trade: "Network story — let goods, credit and rumour move the plot between ports.",
  exploration: "Journey structure — the horizon as a character, logistics as drama.",
  conflict: "Pressure-cooker — narrow the timeline, widen the human stakes.",
  culture: "Ideas-with-consequences — show a text or image changing what people do next.",
  science: "Detection story — an anomaly, an instrument, and a model that survives scrutiny.",
  catastrophe: "Ensemble survival — statistics rendered as individual, sequential choices.",
};

/** Composes an original, creator-ready brief from authored event ingredients. */
export function buildBrief(event: HistoricalEvent): StoryBrief {
  const when = yearLabel(event.year);
  const cat = CATEGORY_META[event.category];
  return {
    hook: event.hook,
    logline: `${when} · ${event.place}: ${event.summary}`,
    acts: [
      {
        title: "Act I — The world before",
        body: `Open in ${event.place}, ${when}. Introduce ${event.cast} through a small, concrete routine. Establish what everyone assumes is stable, then let ${event.tension} make that assumption impossible to hold. Seed ${event.motif} as a recurring image before anything changes.`,
      },
      {
        title: "Act II — The turn",
        body: `${event.summary} Keep the camera close to ${event.cast} as ${event.tension} escalates into a decision nobody can take back. Give the middle one reversible victory and one irreversible cost; resist the urge to explain the whole era — let a single object, route or room carry the scale.`,
      },
      {
        title: "Act III — The echo",
        body: `Land on ${event.legacy}. Resolve the immediate scene for your characters, then pull back to the map and let the consequence travel beyond them. Close on ${event.motif} one last time, changed by what the audience now knows.`,
      },
    ],
    visuals: [
      `Hero frame: ${event.motif}, shot from above with period light, grain and a restrained ${cat.color} accent.`,
      `Animated isoline map: a pulse at ${event.place} spreading along trade and travel lines, dissolving into archive-style contour marks.`,
      `Three-panel storyboard: ${event.cast} → ${event.tension} → ${event.legacy}, with captions kept under eight words.`,
      `Texture library to collect: local material, handwriting, weather and one close-up of a hand at work in ${event.place}.`,
    ],
    beats: [
      `Cold open: ${event.hook}`,
      `Stakes line: ${event.tension}`,
      `Who to follow: ${event.cast}`,
      `Where to point the camera: ${event.place} (${Math.abs(event.lat).toFixed(1)}°${event.lat >= 0 ? "N" : "S"}, ${Math.abs(event.lon).toFixed(1)}°${event.lon >= 0 ? "E" : "W"})`,
      `Lasting image: ${event.legacy}`,
    ],
    angle: ANGLES[event.category],
  };
}

export function briefToText(event: HistoricalEvent, brief: StoryBrief): string {
  return [
    `STORY BRIEF — ${event.title}`,
    `${yearLabel(event.year)} · ${event.place} · ${CATEGORY_META[event.category].label}`,
    "",
    `HOOK\n${brief.hook}`,
    "",
    `LOGLINE\n${brief.logline}`,
    "",
    `NARRATIVE ANGLE\n${brief.angle}`,
    "",
    ...brief.acts.flatMap((a) => [`${a.title.toUpperCase()}\n${a.body}`, ""]),
    "VISUAL IDEAS",
    ...brief.visuals.map((v, i) => `${i + 1}. ${v}`),
    "",
    "BEATS TO KEEP",
    ...brief.beats.map((b) => `• ${b}`),
    "",
    "Generated in ChronAtlas from community-curated historical facts. Verify dates and context before publishing.",
  ].join("\n");
}
