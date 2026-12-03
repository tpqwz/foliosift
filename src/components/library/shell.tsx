import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { ArrowUp, BookOpen, Library, Menu, Quote, Search, Settings, Users } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { listOf, personaSlug } from "@/lib/corpus/dublin";
import type { Work } from "@/lib/corpus/types";
import { forgetPlace, placeLabel, useChapterWheel, useLastWork, useReadingPlace } from "@/lib/place";
import { useHydrated, usePrefs, useRemovalLabel } from "@/lib/prefs";
import { releaseImport, useImportActivity } from "@/lib/import-activity";
import { classicsSnapshot, subscribeClassics } from "@/lib/classics/import-many";
import { useBackLayer } from "@/lib/back";
import { readLastSearch, searchActive, type LibrarySearch } from "@/lib/search-state";
import { useSemantic } from "@/lib/search/embedder";
import { ensureThesaurus } from "@/lib/search/concepts";
import { startOffline } from "@/lib/pwa";
import { useLibrary } from "@/lib/use-library";
import { useVisualViewport } from "@/lib/visual-viewport";
import { SettingsDialog } from "./settings-dialog";
import { ImportStatus } from "./import-status";
import { ChapterFinder } from "./chapter-finder";

const EMPTY_SEARCH = { q: "", w: "", lang: "", author: "", form: "", period: "", genre: "" };

export function Shell({
  query = "",
  children,
}: {
  query?: string;
  children: ReactNode;
}) {
  const [settings, setSettings] = useState(false);
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 240);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const [importOpen, setImportOpen] = useState(false);
  const [homeSearch, setHomeSearch] = useState<LibrarySearch>(EMPTY_SEARCH);
  const excerptCount = usePrefs((s) => s.excerpts.length);
  const stickyHeader = usePrefs((s) => s.stickyHeader);
  const storedNav = usePrefs((s) => s.navPlace);
  const navPlace = storedNav === "left" || storedNav === "right" ? storedNav : "bottom";
  const path = useRouterState({ select: (s) => s.location.pathname });
  const workId = useRouterState({
    select: (s) => {
      for (let i = s.matches.length - 1; i >= 0; i--) {
        const params = s.matches[i]?.params;
        if (params && "workId" in params && typeof params.workId === "string") return params.workId;
      }
      return "";
    },
  });
  const slug = useRouterState({
    select: (s) => {
      for (let i = s.matches.length - 1; i >= 0; i--) {
        const params = s.matches[i]?.params;
        if (params && "slug" in params && typeof params.slug === "string") return params.slug;
      }
      return "";
    },
  });
  const { works } = useLibrary();
  const hydrated = useHydrated();
  const remembered = useLastWork();
  const readerId = remembered && (works.some((work) => work.id === remembered) || !hydrated) ? remembered : "";
  const removing = useRemovalLabel();
  const incoming = useImportActivity();
  useEffect(() => {
    try {
      if (sessionStorage.getItem("folio-picking")) {
        sessionStorage.removeItem("folio-picking");
        releaseImport("The phone closed the page while choosing a file. Choose it again; the import starts after the file is handed over.", true);
      }
    } catch {
      /* private mode */
    }
  }, []);
  const classics = useSyncExternalStore(subscribeClassics, classicsSnapshot, classicsSnapshot);
  const importLine = incoming.line || (classics.running ? classics.note : "");
  const router = useRouter();
  useVisualViewport();

  useEffect(() => {
    void startOffline(async () => {
      await router.preloadRoute({ to: "/library" });
      await router.preloadRoute({ to: "/read" });
      await router.preloadRoute({ to: "/personas" });
      await router.preloadRoute({ to: "/excerpts" });
      await router.preloadRoute({ to: "/personas/$slug", params: { slug: "homer" } });
      await router.preloadRoute({ to: "/library/$workId", params: { workId: "iliad" } });
      await router.preloadRoute({
        to: "/work/$workId",
        params: { workId: "iliad" },
        search: { q: "", at: "" },
      });
    });
  }, [router]);

  useEffect(() => {
    void Promise.resolve(usePrefs.persist.rehydrate()).then(() => {
      const state = usePrefs.getState();
      if ((state.semantic === "e5" || state.semantic === "gemma") && state.semanticPick !== state.semantic) {
        usePrefs.setState({ semanticPick: state.semantic });
      }
      if (state.semantic === "e5" || state.semantic === "gemma") void useSemantic(state.semantic);
      if (state.concept) void ensureThesaurus();
    });
    return usePrefs.subscribe((state, previous) => {
      if (state.concept && !previous.concept) void ensureThesaurus();
      if (state.semantic !== "e5" && state.semantic !== "gemma") return;
      if (state.imports.length === previous.imports.length && state.removed === previous.removed) return;
      void useSemantic(state.semantic);
    });
  }, []);

  useBackLayer(menu, () => setMenu(false));

  const readerOn = path === "/read" || path.startsWith("/work/");
  const menuOn = menu || settings || path.startsWith("/personas") || path === "/library" || path.startsWith("/library/") || path.startsWith("/series/");

  function openReader() {
    setMenu(false);
    if (readerId) {
      if (path === `/work/${readerId}`) return;
      void router.navigate({ to: "/work/$workId", params: { workId: readerId }, search: { q: "", at: "" } });
      return;
    }
    if (path !== "/read") void router.navigate({ to: "/read" });
  }
  useEffect(() => setHomeSearch(readLastSearch()), [path, query]);
  useEffect(() => {
    if (navPlace !== "bottom") setMenu(false);
  }, [navPlace]);
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 48rem)");
    const close = () => {
      if (wide.matches) setMenu(false);
    };
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);

  const libraryOn = path === "/library" || path.startsWith("/library/") || path.startsWith("/series/");
  const personasOn = path.startsWith("/personas");
  const excerptsOn = path === "/excerpts" || path.startsWith("/excerpts/");
  const chrome = {
    "--folio-dock":
      navPlace === "bottom" ? "calc(4.75rem + env(safe-area-inset-bottom))" : "max(0.75rem, env(safe-area-inset-bottom))",
    "--folio-rail-left": navPlace === "left" ? "calc(5rem + env(safe-area-inset-left))" : "0px",
    "--folio-rail-right": navPlace === "right" ? "calc(5rem + env(safe-area-inset-right))" : "0px",
  } as CSSProperties;

  return (
    <div className="min-h-screen bg-bg text-ink" style={chrome}>
      <div
        className={cn(
          navPlace === "left" && "pl-[calc(5rem+env(safe-area-inset-left))]",
          navPlace === "right" && "pr-[calc(5rem+env(safe-area-inset-right))]",
        )}
      >
      <header className={cn("z-20 border-b border-line bg-bg", stickyHeader && "sticky top-0")}>
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link to="/" search={searchActive(homeSearch) ? homeSearch : EMPTY_SEARCH} aria-label="FolioSift" className="flex shrink-0 items-center gap-2">
            <img src="/favicon.svg" alt="" width="32" height="32" className="size-8 shrink-0" />
            <span className={cn("font-serif text-2xl tracking-wide text-ink", path !== "/" && "hidden lg:inline")}>FolioSift</span>
            {path !== "/" ? <span className="font-serif text-2xl tracking-wide text-ink lg:hidden">FS</span> : null}
          </Link>
          <Crumbs path={path} workId={workId} slug={slug} works={works} query={query} />
        </div>
        {removing ? (
          <p role="status" className="border-t border-line px-4 py-2 text-center text-sm text-muted">
            Removing “{removing}”…
          </p>
        ) : null}
      </header>
      {importLine ? (
        <div aria-live="polite" className="pointer-events-none folio-above-nav top-16 z-30 flex justify-center px-4" style={{ bottom: "auto" }}>
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="pointer-events-auto max-w-md truncate rounded-md border border-line bg-surface px-3 py-2 text-sm text-muted"
          >
            {importLine}
          </button>
        </div>
      ) : null}
      {importOpen && importLine ? (
        <ImportStatus
          line={importLine}
          running={incoming.running}
          classics={classics}
          onClose={() => setImportOpen(false)}
        />
      ) : null}
      <main
        className={cn(
          "mx-auto max-w-6xl px-4 py-6",
          navPlace === "bottom" ? "pb-[calc(6.5rem+env(safe-area-inset-bottom))]" : "pb-8",
        )}
      >
        {children}
      </main>
      </div>
      <nav
        className={cn(
          "fixed z-50 bg-bg",
          navPlace === "bottom" && "inset-x-0 bottom-0 border-t border-line pb-[env(safe-area-inset-bottom)]",
          navPlace === "left" &&
            "inset-y-0 left-0 w-[calc(5rem+env(safe-area-inset-left))] overflow-y-auto border-r border-line pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]",
          navPlace === "right" &&
            "inset-y-0 right-0 w-[calc(5rem+env(safe-area-inset-right))] overflow-y-auto border-l border-line pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pr-[env(safe-area-inset-right)]",
        )}
      >
        {navPlace === "bottom" ? (
          <>
            <ul className="mx-auto grid max-w-6xl grid-cols-4 md:hidden">
              <DockSearch homeSearch={homeSearch} active={path === "/"} />
              <DockReader active={readerOn} onOpen={openReader} />
              <DockExcerpts active={excerptsOn} count={excerptCount} />
              <li>
                <button
                  type="button"
                  aria-label="Menu"
                  aria-expanded={menu}
                  onClick={() => setMenu((open) => !open)}
                  className={dockClass(menuOn)}
                >
                  <DockMark icon={Menu} />
                  Menu
                </button>
              </li>
            </ul>
            <ul className="mx-auto hidden max-w-6xl grid-cols-7 md:grid">
              <DockSearch homeSearch={homeSearch} active={path === "/"} />
              <DockReader active={readerOn} onOpen={openReader} />
              <DockExcerpts active={excerptsOn} count={excerptCount} />
              <DockLibrary active={libraryOn} />
              <DockPersonas active={personasOn} />
              <DockSettings active={settings} onOpen={() => setSettings(true)} />
            </ul>
          </>
        ) : (
          <ul className="flex min-h-full flex-col">
            <DockSearch homeSearch={homeSearch} active={path === "/"} />
            <DockReader active={readerOn} onOpen={openReader} />
            <DockExcerpts active={excerptsOn} count={excerptCount} />
            <DockLibrary active={libraryOn} />
            <DockPersonas active={personasOn} />
            <DockSettings active={settings} onOpen={() => setSettings(true)} />
          </ul>
        )}
      </nav>
      {scrolled ? (
        <button
          type="button"
          aria-label="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className={cn(
            "fixed z-40 flex size-11 items-center justify-center rounded-md border border-line bg-surface text-ink",
            navPlace === "right"
              ? "right-[calc(5.75rem+env(safe-area-inset-right))]"
              : "right-[max(0.75rem,env(safe-area-inset-right))]",
            navPlace === "bottom"
              ? "bottom-[calc(5.5rem+env(safe-area-inset-bottom))]"
              : "bottom-[max(0.75rem,env(safe-area-inset-bottom))]",
          )}
        >
          <ArrowUp className="size-5" aria-hidden="true" />
        </button>
      ) : null}
      {menu ? (
        <div className="fixed inset-0 z-[60]" onClick={() => setMenu(false)}>
          <div
            role="menu"
            aria-label="More views"
            className="absolute right-2 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] w-56 rounded-md border border-line bg-bg p-1"
            onClick={(event) => event.stopPropagation()}
          >
            <Link
              role="menuitem"
              to="/library"
              onClick={() => setMenu(false)}
              className={cn(
                "flex h-11 items-center gap-2 rounded-md px-3 text-sm",
                path === "/library" || path.startsWith("/library/") || path.startsWith("/series/") ? "text-accent" : "text-ink",
              )}
            >
              <Library className="size-4" aria-hidden="true" />
              Library
            </Link>
            <Link
              role="menuitem"
              to="/personas"
              onClick={() => setMenu(false)}
              className={cn(
                "flex h-11 items-center gap-2 rounded-md px-3 text-sm",
                path.startsWith("/personas") ? "text-accent" : "text-ink",
              )}
            >
              <Users className="size-4" aria-hidden="true" />
              Personas
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenu(false);
                setSettings(true);
              }}
              className="flex h-11 w-full items-center gap-2 rounded-md px-3 text-left text-sm text-ink"
            >
              <Settings className="size-4" aria-hidden="true" />
              Settings
            </button>
          </div>
        </div>
      ) : null}
      {settings ? <SettingsDialog open onClose={() => setSettings(false)} /> : null}
    </div>
  );
}

function dockClass(active: boolean) {
  return cn(
    "flex h-14 w-full flex-col items-center justify-center gap-0.5 px-1 text-xs",
    active ? "text-accent" : "text-muted",
  );
}

function DockMark({ icon: Icon, badge }: { icon: typeof Search; badge?: number }) {
  return (
    <span className="relative">
      <Icon className="size-5" aria-hidden="true" />
      {badge && badge > 0 ? (
        <span className="absolute -top-2 -right-3 rounded-sm bg-accent px-1 text-xs leading-4 text-bg">{badge}</span>
      ) : null}
    </span>
  );
}

function DockSearch({ homeSearch, active }: { homeSearch: LibrarySearch; active: boolean }) {
  return (
    <li>
      <Link to="/" search={searchActive(homeSearch) ? homeSearch : EMPTY_SEARCH} className={dockClass(active)}>
        <DockMark icon={Search} />
        Search
      </Link>
    </li>
  );
}

function DockReader({ active, onOpen }: { active: boolean; onOpen: () => void }) {
  return (
    <li>
      <button type="button" onClick={onOpen} className={dockClass(active)}>
        <DockMark icon={BookOpen} />
        Reader
      </button>
    </li>
  );
}

function DockExcerpts({ active, count }: { active: boolean; count: number }) {
  return (
    <li>
      <Link to="/excerpts" className={dockClass(active)}>
        <DockMark icon={Quote} badge={count} />
        Excerpts
      </Link>
    </li>
  );
}

function DockLibrary({ active }: { active: boolean }) {
  return (
    <li>
      <Link to="/library" className={dockClass(active)}>
        <DockMark icon={Library} />
        Library
      </Link>
    </li>
  );
}

function DockPersonas({ active }: { active: boolean }) {
  return (
    <li>
      <Link to="/personas" className={dockClass(active)}>
        <DockMark icon={Users} />
        Personas
      </Link>
    </li>
  );
}

function DockSettings({ active, onOpen }: { active: boolean; onOpen: () => void }) {
  return (
    <li>
      <button type="button" onClick={onOpen} className={dockClass(active)}>
        <DockMark icon={Settings} />
        Settings
      </button>
    </li>
  );
}

function Crumbs({
  path,
  workId,
  slug,
  works,
  query,
}: {
  path: string;
  workId: string;
  slug: string;
  works: Work[];
  query: string;
}) {
  const reading = useReadingPlace();
  const chapters = useChapterWheel(path.startsWith("/work/") ? workId : "");
  const router = useRouter();
  const [wheel, setWheel] = useState<"" | "chapter" | "part">("");
  useBackLayer(Boolean(wheel), () => setWheel(""));
  const work = workId ? works.find((item) => item.id === workId) : undefined;
  const title = work?.title || workId;
  const persona =
    (slug && works.flatMap((item) => listOf(item.author)).find((name) => personaSlug(name) === slug)) || slug;
  const currentChapter =
    chapters.find((chapter) => chapter.id === reading.sectionId) ||
    chapters.find((chapter) => chapter.parts.some((part) => part.id === reading.sectionId));
  const currentPart = currentChapter?.parts.find((part) => part.id === reading.sectionId);
  const chapterLabel = currentChapter?.heading || placeLabel(reading.heading) || "Chapters";
  const partLabel = currentPart?.heading || chapterLabel;

  type Crumb = { key: string; label: string; to?: "/" | "/library" | "/library/$workId" | "/personas" | "/work/$workId"; wheel?: "chapter" | "part" };
  const crumbs: Crumb[] = [];
  if (path === "/library") crumbs.push({ key: "library", label: "Library" });
  else if (path.startsWith("/library/") && workId) {
    crumbs.push({ key: "library", label: "Library", to: "/library" });
    crumbs.push({ key: "volume", label: title });
  } else if (path.startsWith("/work/") && workId) {
    crumbs.push({ key: "work", label: title, to: "/work/$workId" });
    crumbs.push({ key: "chapter", label: chapterLabel, wheel: "chapter" });
    const nested = chapters.some((chapter) => chapter.parts.some((part) => part.id !== chapter.id));
    if (nested) crumbs.push({ key: "part", label: partLabel, wheel: "part" });
  } else if (path === "/personas") crumbs.push({ key: "personas", label: "Personas" });
  else if (path.startsWith("/personas/") && slug) {
    crumbs.push({ key: "personas", label: "Personas", to: "/personas" });
    crumbs.push({ key: "persona", label: persona });
  } else if (path === "/excerpts") crumbs.push({ key: "excerpts", label: "Excerpts" });
  else if (path === "/read") crumbs.push({ key: "reader", label: "Reader" });

  function openChapter(sectionId: string) {
    setWheel("");
    void router.navigate({
      to: "/work/$workId",
      params: { workId },
      search: { q: query, at: sectionId },
      replace: true,
      resetScroll: false,
    });
  }

  if (!crumbs.length) {
    return <span className="hidden min-w-0 truncate text-sm text-muted sm:inline">a private library</span>;
  }

  return (
    <>
      <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
        <ol className="flex min-w-0 items-center overflow-hidden text-sm text-muted">
          {crumbs.map((crumb, index) => {
            const last = index === crumbs.length - 1;
            const className = cn("min-w-0 truncate", last ? "text-ink" : "hover:text-ink");
            let node: ReactNode;
            if (crumb.wheel) {
              node = (
                <button
                  type="button"
                  className={className}
                  aria-haspopup="dialog"
                  aria-expanded={wheel === crumb.wheel}
                  onClick={() => chapters.length && crumb.wheel && setWheel(crumb.wheel)}
                >
                  {crumb.label}
                </button>
              );
            } else if (crumb.to === "/library") {
              node = (
                <Link to="/library" className={className}>
                  {crumb.label}
                </Link>
              );
            } else if (crumb.to === "/library/$workId") {
              node = (
                <Link to="/library/$workId" params={{ workId }} className={className}>
                  {crumb.label}
                </Link>
              );
            } else if (crumb.to === "/work/$workId") {
              node = (
                <Link
                  to="/work/$workId"
                  params={{ workId }}
                  search={{ q: query, at: "" }}
                  className={className}
                  onClick={() => {
                    forgetPlace(workId);
                    window.scrollTo({ top: 0 });
                  }}
                >
                  {crumb.label}
                </Link>
              );
            } else if (crumb.to === "/personas") {
              node = (
                <Link to="/personas" className={className}>
                  {crumb.label}
                </Link>
              );
            } else {
              node = <span className={className}>{crumb.label}</span>;
            }
            return (
              <li
                key={crumb.key}
                className={cn(
                  "flex min-w-0 items-center",
                  crumb.key === "section"
                    ? "max-w-[46%] shrink-0"
                    : crumb.key === "work" || crumb.key === "volume" || crumb.key === "persona"
                      ? "shrink"
                      : "shrink-0",
                )}
              >
                <span className="shrink-0 px-1.5" aria-hidden="true">
                  /
                </span>
                {node}
              </li>
            );
          })}
        </ol>
      </nav>
      {wheel && chapters.length ? (
        <ChapterWheel
          chapters={chapters}
          current={chapterLabel}
          focus={wheel}
          onClose={() => setWheel("")}
          onOpen={openChapter}
        />
      ) : null}
    </>
  );
}

function ChapterWheel({
  chapters,
  current,
  focus,
  onClose,
  onOpen,
}: {
  chapters: { id: string; heading: string; parts?: { id: string; heading: string }[] }[];
  current: string;
  focus: "chapter" | "part";
  onClose: () => void;
  onOpen: (sectionId: string) => void;
}) {
  const start = Math.max(0, chapters.findIndex((chapter) => chapter.heading === current));
  const [picked, setPicked] = useState(start);
  const chapter = chapters[picked] ?? chapters[0];
  const parts = chapter?.parts ?? [];
  useEffect(() => {
    if (chapters.length <= 80) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [chapters.length, onClose]);
  if (chapters.length > 80) {
    return (
      <div className="fixed inset-0 z-[60]" onClick={onClose}>
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Chapters"
          className="absolute inset-x-3 top-[4.25rem] mx-auto w-full max-w-sm rounded-md border border-line bg-bg p-3"
          onClick={(event) => event.stopPropagation()}
        >
          <p className="px-1 text-xs tracking-wide text-muted uppercase">Jump to a chapter</p>
          <div className="mt-2">
            <ChapterFinder chapters={chapters} onOpen={onOpen} />
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="fixed inset-0 z-[60]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Chapters"
        className={cn("absolute inset-x-3 top-[4.25rem] mx-auto w-full rounded-md border border-line bg-bg p-3", parts.length ? "max-w-xl" : "max-w-sm")}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={cn("grid gap-3 sm:grid-cols-2", focus === "part" && "flex flex-col-reverse sm:grid")}>
          <div>
            <p className="px-1 text-xs tracking-wide text-muted uppercase">Chapter</p>
            <ChapterSnap chapters={chapters} current={current} onClose={onClose} onOpen={onOpen} onSelect={setPicked} embedded />
          </div>
          <div>
            <p className="px-1 text-xs tracking-wide text-muted uppercase">Part</p>
            <ChapterSnap chapters={parts.length ? parts : chapters} current={focus === "part" ? current : ""} onClose={onClose} onOpen={onOpen} embedded keys={false} />
          </div>
        </div>
      </div>
    </div>
  );
}

function ChapterSnap({
  chapters,
  current,
  onClose,
  onOpen,
  onSelect,
  embedded = false,
  keys = true,
}: {
  chapters: { id: string; heading: string }[];
  current: string;
  onClose: () => void;
  onOpen: (sectionId: string) => void;
  onSelect?: (index: number) => void;
  embedded?: boolean;
  keys?: boolean;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const follow = useRef(false);
  const start = Math.max(0, chapters.findIndex((chapter) => chapter.heading === current));
  const [selected, setSelected] = useState(start);

  function centerRow(index: number) {
    const root = listRef.current;
    const row = root?.querySelector<HTMLElement>(`[data-index="${index}"]`);
    if (!root || !row) return;
    root.scrollTop = row.offsetTop - root.clientHeight / 2 + row.clientHeight / 2;
  }

  useLayoutEffect(() => {
    centerRow(start);
  }, [start]);

  useEffect(() => {
    if (!keys) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        follow.current = true;
        setSelected((index) => {
          const next = Math.min(chapters.length - 1, Math.max(0, event.key === "ArrowDown" ? index + 1 : index - 1));
          onSelect?.(next);
          return next;
        });
      }
      if (event.key === "Enter") {
        const chapter = chapters[selected];
        if (chapter) onOpen(chapter.id);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [chapters, keys, onClose, onOpen, selected]);

  useEffect(() => {
    if (!follow.current) return;
    follow.current = false;
    centerRow(selected);
  }, [selected]);

  function pickFromScroll() {
    const root = listRef.current;
    if (!root) return;
    const mid = root.getBoundingClientRect().top + root.clientHeight / 2;
    let best = 0;
    let dist = Number.POSITIVE_INFINITY;
    root.querySelectorAll<HTMLElement>("[data-index]").forEach((node) => {
      const box = node.getBoundingClientRect();
      const gap = Math.abs(box.top + box.height / 2 - mid);
      if (gap < dist) {
        dist = gap;
        best = Number(node.dataset.index);
      }
    });
    setSelected((current) => {
      if (current !== best) onSelect?.(best);
      return current === best ? current : best;
    });
  }

  const list = (
    <div className="relative mt-2">
      <div className="pointer-events-none absolute inset-x-0 top-1/2 h-11 -translate-y-1/2 rounded-md border border-accent/40 bg-accent-soft" />
      <div
        ref={listRef}
        className="relative h-56 snap-y snap-mandatory overflow-y-auto overscroll-contain py-[5.625rem]"
        onScroll={pickFromScroll}
      >
        {chapters.map((chapter, index) => (
          <button
            key={chapter.id}
            type="button"
            data-index={index}
            className={cn(
              "flex h-11 w-full snap-center items-center px-3 text-left text-sm",
              index === selected ? "text-ink" : "text-muted",
            )}
            onClick={() => onOpen(chapter.id)}
          >
            <span className="truncate">{chapter.heading}</span>
          </button>
        ))}
      </div>
    </div>
  );
  if (embedded) return list;
  return (
    <div className="fixed inset-0 z-[60]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Chapters"
        className="absolute inset-x-3 top-[4.25rem] mx-auto w-full max-w-sm rounded-md border border-line bg-bg p-3"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="px-1 text-xs tracking-wide text-muted uppercase">Jump to a chapter</p>
        {list}
      </div>
    </div>
  );
}
