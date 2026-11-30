import { useState, useSyncExternalStore } from "react";
import { BETTER_SHELVES, listBetterBooks, type BetterBook } from "@/lib/classics/better";
import { classicsSnapshot, pauseClassics, startBetterBook, startBetterShelf, startClassics, startOptional, subscribeClassics } from "@/lib/classics/import-many";
import { OPTIONAL, OPTIONAL_GROUPS, optionalByGroup } from "@/lib/corpus/optional";

const SHELF_LABEL: Record<string, string> = {
  "classic-literature": "Classic literature",
  "epics-legends": "Epics and legends",
  "mythology-folklore": "Mythology and folklore",
  "plays-dramas": "Plays and dramas",
  novels: "Novels",
  "victorian-fiction": "Victorian fiction",
  "british-literature": "British literature",
  "british-poetry": "British poetry",
  "american-literature": "American literature",
  "american-poetry": "American poetry",
  "french-literature": "French literature",
  "german-literature": "German literature",
  "short-stories": "Short stories",
  biographies: "Biographies",
};

export function CollectionsPanel() {
  const classics = useSyncExternalStore(subscribeClassics, classicsSnapshot, classicsSnapshot);
  const [open, setOpen] = useState<"better" | "folio" | "classics" | null>(null);
  const [shelf, setShelf] = useState<string | null>(null);
  const [books, setBooks] = useState<BetterBook[]>([]);
  const [listing, setListing] = useState(false);
  const [query, setQuery] = useState("");

  async function openShelf(slug: string) {
    setShelf(slug);
    setListing(true);
    setBooks([]);
    const listed = await listBetterBooks({ data: { slug, page: 1 } }).catch(() => ({ books: [], pages: 0 }));
    setBooks(listed.books);
    setListing(false);
  }

  const filtered = OPTIONAL.filter((work) => {
    const hay = `${work.author} ${work.title}`.toLowerCase();
    return hay.includes(query.toLowerCase());
  });

  return (
    <div className="mt-4">
      <p className="text-sm leading-relaxed text-muted">
        The desk holds a few volumes. The rest are fetched when you ask: a Better Gutenberg shelf, the volumes that used
        to ship, or one text at a time. Already on the shelf is skipped.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => setOpen(open === "better" ? null : "better")} className="h-11 rounded-md border border-line bg-surface px-4 text-sm">
          Better Gutenberg
        </button>
        <button type="button" onClick={() => setOpen(open === "folio" ? null : "folio")} className="h-11 rounded-md border border-line bg-surface px-4 text-sm">
          FolioSift volumes
        </button>
        <button type="button" onClick={() => setOpen(open === "classics" ? null : "classics")} className="h-11 rounded-md border border-line bg-surface px-4 text-sm">
          Specialist classics
        </button>
      </div>

      {open === "better" ? (
        <div className="mt-3">
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={classics.running} onClick={() => (classics.running ? pauseClassics() : startClassics())} className="h-11 rounded-md bg-accent px-4 text-sm text-bg disabled:opacity-50">
              {classics.running ? "Pause" : "Fetch every shelf"}
            </button>
          </div>
          <ul className="mt-2 border-t border-line text-sm">
            {BETTER_SHELVES.map((slug) => (
              <li key={slug} className="flex items-center justify-between gap-2 border-b border-line py-2">
                <span>{SHELF_LABEL[slug] ?? slug}</span>
                <span className="flex gap-2">
                  <button type="button" onClick={() => void openShelf(slug)} className="h-9 rounded-md border border-line px-3 text-xs">
                    List
                  </button>
                  <button type="button" disabled={classics.running} onClick={() => startBetterShelf(slug)} className="h-9 rounded-md bg-accent px-3 text-xs text-bg disabled:opacity-50">
                    Fetch
                  </button>
                </span>
              </li>
            ))}
          </ul>
          {shelf ? (
            <div className="mt-3">
              <p className="text-sm text-muted">{listing ? "Listing…" : `${books.length} on the first page of ${SHELF_LABEL[shelf] ?? shelf}.`}</p>
              <ul className="mt-1 border-t border-line text-sm">
                {books.map((book) => (
                  <li key={book.epub} className="flex items-center justify-between gap-2 border-b border-line py-2">
                    <span className="min-w-0">
                      <span className="block truncate">{book.title}</span>
                      <span className="block truncate text-xs text-muted">{book.author}</span>
                    </span>
                    <button type="button" disabled={classics.running} onClick={() => startBetterBook(book)} className="h-9 shrink-0 rounded-md border border-line px-3 text-xs disabled:opacity-50">
                      Fetch
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      {open === "folio" ? (
        <div className="mt-3">
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={classics.running} onClick={() => startOptional(OPTIONAL.map((work) => work.id))} className="h-11 rounded-md bg-accent px-4 text-sm text-bg disabled:opacity-50">
              Fetch all of these
            </button>
          </div>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search these titles"
            className="mt-2 h-11 w-full rounded-md border border-line bg-surface px-3 text-sm"
          />
          {OPTIONAL_GROUPS.map((group) => {
            const rows = filtered.filter((work) => work.group === group);
            if (!rows.length) return null;
            return (
              <div key={group} className="mt-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-medium tracking-wide text-muted uppercase">{group}</h4>
                  <button type="button" disabled={classics.running} onClick={() => startOptional(optionalByGroup(group).map((work) => work.id))} className="h-8 rounded-md border border-line px-3 text-xs disabled:opacity-50">
                    Fetch group
                  </button>
                </div>
                <ul className="mt-1 border-t border-line text-sm">
                  {rows.map((work) => (
                    <li key={work.id} className="flex items-center justify-between gap-2 border-b border-line py-2">
                      <span className="min-w-0">
                        <span className="block truncate">{work.title}</span>
                        <span className="block truncate text-xs text-muted">{work.author}</span>
                      </span>
                      <button type="button" disabled={classics.running} onClick={() => startOptional([work.id])} className="h-9 shrink-0 rounded-md border border-line px-3 text-xs disabled:opacity-50">
                        Fetch
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      ) : null}

      {open === "classics" ? (
        <div className="mt-3">
          <p className="text-sm text-muted">The specialist list is fetched from Project Gutenberg after the Better Gutenberg shelves, or on its own here.</p>
          <button type="button" disabled={classics.running} onClick={() => (classics.running ? pauseClassics() : startClassics())} className="mt-2 h-11 rounded-md bg-accent px-4 text-sm text-bg disabled:opacity-50">
            {classics.running ? "Pause" : "Fetch the specialist list"}
          </button>
        </div>
      ) : null}

      {classics.note ? <p className="mt-2 text-sm text-muted">{classics.note}</p> : null}
    </div>
  );
}
