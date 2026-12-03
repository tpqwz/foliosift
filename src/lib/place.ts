import { useSyncExternalStore } from "react";

export type ReadingPlace = { sectionId: string; heading: string };

const EMPTY: ReadingPlace = { sectionId: "", heading: "" };
const KEY = "folio-places";

let place = EMPTY;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function readPlaces(): Record<string, ReadingPlace> {
  if (typeof localStorage === "undefined") return {};
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as Record<string, ReadingPlace>;
  } catch {
    return {};
  }
}

const placeCache = new Map<string, ReadingPlace | null>();

export function storedPlace(workId: string): ReadingPlace | null {
  const item = readPlaces()[workId];
  const next: ReadingPlace | null =
    item?.sectionId && item.heading ? { sectionId: item.sectionId, heading: item.heading } : null;
  const prev = placeCache.get(workId) ?? null;
  if (prev?.sectionId === next?.sectionId && prev?.heading === next?.heading) return prev;
  placeCache.set(workId, next);
  return next;
}

function writePlace(workId: string, next: ReadingPlace) {
  if (!workId || !next.sectionId || !next.heading) return;
  try {
    const all = readPlaces();
    if (all[workId]?.sectionId === next.sectionId && all[workId]?.heading === next.heading) return;
    all[workId] = { sectionId: next.sectionId, heading: next.heading };
    localStorage.setItem(KEY, JSON.stringify(all));
    emit();
  } catch {
    /* private mode */
  }
}

export function setReadingPlace(next: ReadingPlace, workId = "") {
  if (next.sectionId === place.sectionId && next.heading === place.heading) {
    if (workId) writePlace(workId, next);
    return;
  }
  place = next.heading ? next : EMPTY;
  if (workId && place.sectionId) writePlace(workId, place);
  emit();
}

const LAST = "folio-reading";
let lastId = "";
let lastKnown = false;

function readLastId(): string {
  if (lastKnown) return lastId;
  lastKnown = true;
  if (typeof localStorage === "undefined") return "";
  try {
    const stored = localStorage.getItem(LAST);
    if (stored) {
      lastId = stored;
      return lastId;
    }
    const keys = Object.keys(readPlaces());
    lastId = keys[keys.length - 1] ?? "";
  } catch {
    lastId = "";
  }
  return lastId;
}

/** The volume the reader should reopen. It changes only when another volume is opened. */
export function setLastWork(id: string) {
  if (!id) return;
  readLastId();
  if (lastId === id) return;
  lastId = id;
  try {
    localStorage.setItem(LAST, id);
  } catch {
    /* private mode */
  }
  emit();
}

export function useLastWork(): string {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => readLastId(),
    () => "",
  );
}

export function clearReadingPlace() {
  if (!place.heading) return;
  place = EMPTY;
  emit();
}

/** Forget where a volume was left, so the title can open it at the start. */
export function forgetPlace(workId: string) {
  if (!workId) return;
  place = EMPTY;
  try {
    const all = readPlaces();
    if (!all[workId]) return;
    delete all[workId];
    localStorage.setItem(KEY, JSON.stringify(all));
    placeCache.delete(workId);
    emit();
  } catch {
    /* private mode */
  }
}

export function useReadingPlace(): ReadingPlace {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => place,
    () => EMPTY,
  );
}

export function useStoredPlace(workId: string): ReadingPlace | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => storedPlace(workId),
    () => null,
  );
}

/** A section titled only "Text" or "Text · 2" is a split, not a chapter. */
export function isPlainTextHeading(heading: string): boolean {
  return /^text(?:\s·\s\d+)?$/i.test(heading.trim());
}

/** Number plain splits as Text 1, Text 2, … so each can be a breadcrumb. Real chapters stay as they are. */
export function withTextParts<T extends { heading: string }>(sections: T[]): T[] {
  if (sections.length < 2 || !sections.every((section) => isPlainTextHeading(section.heading))) return sections;
  return sections.map((section, index) => ({ ...section, heading: `Text ${index + 1}` }));
}

/** Breadcrumb label. Chapter chunks collapse to the chapter; plain splits stay numbered. */
export function placeLabel(heading: string): string {
  const trimmed = heading.trim();
  const plain = /^text(?:\s·\s(\d+))?$/i.exec(trimmed);
  if (plain) return `Text ${plain[1] ?? "1"}`;
  return trimmed.replace(/\s·\s\d+$/, "");
}

export type ChapterPart = { id: string; heading: string };
export type ChapterStop = { id: string; heading: string; parts: ChapterPart[] };

const PART = /^\*\*([^*\n]{1,120})\*\*/gm;

/** Bold part titles an import left inside a chapter. */
export function chapterParts(sectionId: string, text: string): ChapterPart[] {
  const parts: ChapterPart[] = [];
  let match: RegExpExecArray | null;
  const seen = new Set<string>();
  while ((match = PART.exec(text))) {
    const heading = match[1].trim();
    if (!heading || seen.has(heading)) continue;
    seen.add(heading);
    parts.push({ id: `${sectionId}#${parts.length}`, heading });
  }
  return parts.length >= 3 ? parts : [];
}

let wheelWork = "";
let wheelChapters: ChapterStop[] = [];
const wheelListeners = new Set<() => void>();

function emitWheel() {
  wheelListeners.forEach((listener) => listener());
}


/** Chapters for the first wheel, and the parts under each for the second. */
function wheelStops(sections: { id: string; heading: string; text?: string; level?: number }[]): ChapterStop[] {
  const levels = sections.map((section) => section.level).filter((level): level is number => typeof level === "number");
  const top = levels.length ? Math.min(...levels) : 0;
  const hasNest = top > 0 && levels.some((level) => level > top);
  const stops: ChapterStop[] = [];
  const seen = new Set<string>();
  if (!hasNest) {
    for (const section of sections) {
      const heading = section.heading.replace(/\s·\s\d+$/, "").trim() || section.heading;
      if (!heading || seen.has(heading)) continue;
      seen.add(heading);
      const inner = section.text ? chapterParts(section.id, section.text) : [];
      stops.push({ id: section.id, heading, parts: inner.length ? inner : [] });
    }
    if (stops.every((stop) => !stop.parts.length)) {
      for (const stop of stops) stop.parts = stops.map((item) => ({ id: item.id, heading: item.heading }));
    }
    return stops;
  }
  let current: ChapterStop | null = null;
  for (const section of sections) {
    const heading = section.heading.replace(/\s·\s\d+$/, "").trim() || section.heading;
    if (!heading) continue;
    if ((section.level ?? top) <= top) {
      if (seen.has(heading)) continue;
      seen.add(heading);
      current = { id: section.id, heading, parts: section.text ? chapterParts(section.id, section.text) : [] };
      stops.push(current);
      continue;
    }
    if (!current) {
      current = { id: section.id, heading, parts: [] };
      stops.push(current);
    }
    current.parts.push({ id: section.id, heading });
  }
  return stops;
}

/** Chapters of the open volume, one stop per heading. Chunk splits stay inside the chapter. */
export function setChapterWheel(workId: string, sections: { id: string; heading: string; text?: string; level?: number }[]) {
  const stops = wheelStops(sections);
  if (wheelWork === workId && wheelChapters.length === stops.length && wheelChapters.every((stop, index) => stop.id === stops[index]?.id)) {
    return;
  }
  wheelWork = workId;
  wheelChapters = stops;
  emitWheel();
}

export function clearChapterWheel(workId: string) {
  if (wheelWork !== workId) return;
  wheelWork = "";
  wheelChapters = [];
  emitWheel();
}

const NO_CHAPTERS: ChapterStop[] = [];

export function useChapterWheel(workId: string): ChapterStop[] {
  return useSyncExternalStore(
    (listener) => {
      wheelListeners.add(listener);
      return () => wheelListeners.delete(listener);
    },
    () => (wheelWork === workId ? wheelChapters : NO_CHAPTERS),
    () => NO_CHAPTERS,
  );
}