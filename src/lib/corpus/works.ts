import { chunkWork } from "./markup.ts";
import { SAMPLE_STAMPS } from "./sample-stamps.ts";
import type { CatalogIds, Section, Work } from "./types";

const COVERS: Record<string, string> = {
  "works-and-days": "/covers/works-and-days.jpg",
  apology: "/covers/apology.jpg",
  enchiridion: "/covers/enchiridion.jpg",
  rerum: "/covers/rerum.jpg",
};

const DATES: Record<string, string> = {
  "works-and-days": "c. 700 BCE",
  apology: "c. 399 BCE",
  enchiridion: "c. 125 CE",
  compendium: "c. 1000",
  groundwork: "1785",
  "common-sense": "1776",
  didache: "1st–2nd century",
  farewell: "1796",
  "virginia-declaration": "1776",
  "essay-on-criticism": "1717",
};

const WORK_IDS: Record<string, CatalogIds> = {
  "works-and-days": { wikidata: "Q667285", openlibrary: "OL602616W" },
  apology: { wikidata: "Q273668", openlibrary: "OL51948W" },
  enchiridion: { wikidata: "Q2137133", openlibrary: "OL16233356W" },
  compendium: { lccn: "06039840" },
  groundwork: { wikidata: "Q1550565" },
  "essay-on-criticism": { wikidata: "Q482427" },
  "common-sense": { wikidata: "Q746651" },
  didache: { wikidata: "Q751074" },
  farewell: { wikidata: "Q504017" },
  "virginia-declaration": { wikidata: "Q936757" },
};

/** Free in the United States, and still restricted where the term is the author's life plus seventy years. */
const UNITED_STATES: Record<string, true> = {};

function w(
  id: string,
  title: string,
  author: string,
  language: string,
  form: string,
  period: string,
  genre: string,
  edition: string,
  description: string,
): Work {
  return {
    id,
    title,
    author,
    language,
    form,
    period,
    genre,
    edition,
    description,
    rights: UNITED_STATES[id] ? "Public domain in the United States." : "Public domain.",
    date: DATES[id],
    ids: WORK_IDS[id],
    ...(COVERS[id] ? { cover: COVERS[id] } : {}),
    sections: [],
  };
}

/**
 * Full public-domain translations. The prose is fetched from /samples, not
 * bundled here, so the shelf stays a catalog.
 */
export const WORKS: Work[] = [
  w(
    "works-and-days",
    "Works and Days",
    "Hesiod",
    "English",
    "Verse",
    "Archaic",
    "Didactic",
    "Translated by Hugh G. Evelyn-White, 1914",
    "Muses of Pieria who give glory through song, come hither, tell of Zeus your father and chant his praise.",
  ),
  
  w(
    "apology",
    "Apology",
    "Plato",
    "English",
    "Prose",
    "Classical",
    "Philosophy",
    "Translated by Benjamin Jowett",
    "How you, O Athenians, have been affected by my accusers, I cannot tell; but I know that they almost made me forget who I was.",
  ),
  w(
    "enchiridion",
    "Enchiridion",
    "Epictetus",
    "English",
    "Prose",
    "Imperial",
    "Philosophy",
    "Translated by George Long",
    "Of things some are in our power, and others are not. In our power are opinion, movement toward a thing, and desire.",
  ),
  
  
  
  w(
    "compendium",
    "A Compendium on the Soul",
    "Avicenna",
    "English",
    "Prose",
    "Medieval",
    "Philosophy",
    "Translated by Edward Abbott van Dyck",
    "The faculties of the soul, from the outer senses to the intellect, set out on the lines of Aristotle.",
  ),
  
  
  
  w(
    "groundwork",
    "Fundamental Principles of the Metaphysic of Morals",
    "Immanuel Kant",
    "English",
    "Prose",
    "Modern",
    "Philosophy",
    "Translated by Thomas Kingsmill Abbott",
    "From ordinary moral knowledge to the categorical imperative.",
  ),
  
  
  
  
  
  
  
  
  
  
  
  w("common-sense", "Common Sense", "Thomas Paine", "English", "Prose", "Modern", "Politics", "Philadelphia, 1776", "Of government in general, of monarchy, and of the present ability of America."),
  
  w("didache", "The Teaching of the Twelve Apostles", "Anonymous", "English", "Prose", "Classical", "Religion", "English of Hitchcock and Brown, 1884", "The two ways, the rites, and the order of the earliest church manual."),
  
  
  w("farewell", "Farewell Address", "George Washington", "English", "Prose", "Modern", "Politics", "1796", "Friends and fellow-citizens: the resolution to leave the presidency, and the warning that went with it."),
  w("virginia-declaration", "Virginia Declaration of Rights", "George Mason", "English", "Prose", "Modern", "Politics", "12 June 1776", "The rights that pertain to the people of Virginia, and their posterity."),
  
  
  
  
  
  w("essay-on-criticism", "An Essay on Criticism", "Alexander Pope", "English", "Verse", "Modern", "Didactic", "The Works of Alexander Pope, 1717", "’Tis hard to say, if greater want of skill appear in writing or in judging ill. Written in 1709, and printed here from the Works of 1717."),
];

export function authorSortKey(author: string): string {
  const parts = author.split(" ");
  return parts[parts.length - 1] ?? author;
}

export function isSample(id: string): boolean {
  return WORKS.some((work) => work.id === id);
}

export function sampleStamp(id: string): string {
  return SAMPLE_STAMPS[id] ?? "";
}

const sampleText = new Map<string, Promise<Work | null>>();

/** The shipped translation for a catalog id. Cached for the life of the page. */
export function loadSampleText(id: string): Promise<Work | null> {
  const meta = WORKS.find((work) => work.id === id);
  if (!meta) return Promise.resolve(null);
  const pending = sampleText.get(id);
  if (pending) return pending;
  const next = fetchSample(meta);
  sampleText.set(id, next);
  return next;
}

async function fetchSample(meta: Work): Promise<Work | null> {
  try {
    const response = await fetch(`/samples/${meta.id}.json`);
    if (!response.ok) return null;
    const data = (await response.json()) as { sections?: { heading?: string; text?: string }[] };
    const sections: Section[] = [];
    for (const [index, section] of (data.sections ?? []).entries()) {
      const text = section.text ?? "";
      if (!text.trim()) continue;
      sections.push({
        id: `${meta.id}-${sections.length + 1}`,
        heading: section.heading?.trim() || `Section ${index + 1}`,
        text,
      });
    }
    if (!sections.length) return null;
    return chunkWork({ ...meta, sections });
  } catch {
    return null;
  }
}
