import { chunkWork } from "./markup.ts";
import { SAMPLE_STAMPS } from "./sample-stamps.ts";
import type { CatalogIds, Section, Work } from "./types";

const COVERS: Record<string, string> = {
  iliad: "/covers/iliad.jpg",
  odyssey: "/covers/odyssey.jpg",
  "works-and-days": "/covers/works-and-days.jpg",
  republic: "/covers/republic.jpg",
  apology: "/covers/apology.jpg",
  ethics: "/covers/ethics.jpg",
  aeneid: "/covers/aeneid.jpg",
  meditations: "/covers/meditations.jpg",
  enchiridion: "/covers/enchiridion.jpg",
  rerum: "/covers/rerum.jpg",
};

const DATES: Record<string, string> = {
  iliad: "c. 8th century BCE",
  odyssey: "c. 8th century BCE",
  "works-and-days": "c. 700 BCE",
  "golden-verses": "attributed, ancient",
  apology: "c. 399 BCE",
  republic: "c. 375 BCE",
  ethics: "c. 340 BCE",
  aeneid: "19 BCE",
  meditations: "c. 170 CE",
  enchiridion: "c. 125 CE",
  confessions: "397–400",
  compendium: "c. 1000",
  groundwork: "1785",
  "perpetual-peace": "1795",
  "common-sense": "1776",
  "age-of-reason": "1794–1796",
  franklin: "1791",
  didache: "1st–2nd century",
  farewell: "1796",
  "virginia-declaration": "1776",
  "essay-on-criticism": "1717",
};

const WORK_IDS: Record<string, CatalogIds> = {
  iliad: { wikidata: "Q8275", openlibrary: "OL34610657W" },
  odyssey: { wikidata: "Q35160", openlibrary: "OL61982W" },
  "works-and-days": { wikidata: "Q667285", openlibrary: "OL602616W" },
  apology: { wikidata: "Q273668", openlibrary: "OL51948W" },
  republic: { wikidata: "Q123397", openlibrary: "OL51831W" },
  ethics: { wikidata: "Q474537", openlibrary: "OL8273964W" },
  aeneid: { wikidata: "Q60220", openlibrary: "OL17405200W" },
  meditations: { wikidata: "Q1152283", openlibrary: "OL1317211W" },
  enchiridion: { wikidata: "Q2137133", openlibrary: "OL16233356W" },
  confessions: { wikidata: "Q372941" },
  compendium: { lccn: "06039840" },
  "golden-verses": { wikidata: "Q1046042" },
  groundwork: { wikidata: "Q1550565" },
  "perpetual-peace": { wikidata: "Q229583" },
  "essay-on-criticism": { wikidata: "Q482427" },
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
    "iliad",
    "Iliad",
    "Homer",
    "English",
    "Verse",
    "Archaic",
    "Epic",
    "Translated by Samuel Butler, 1898",
    "The quarrel between Agamemnon and Achilles, and the wrath that follows it to the funeral of Hector.",
  ),
  w(
    "odyssey",
    "Odyssey",
    "Homer",
    "English",
    "Verse",
    "Archaic",
    "Epic",
    "Translated by Samuel Butler, 1900",
    "Tell me, O Muse, of that ingenious hero who travelled far and wide after he had sacked the famous town of Troy.",
  ),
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
    "golden-verses",
    "The Golden Verses",
    "Pythagoras",
    "English",
    "Verse",
    "Archaic",
    "Philosophy",
    "Translated, with commentary, by Antoine Fabre d’Olivet",
    "The verses attributed to Pythagoras, together with Fabre d’Olivet’s commentary. No book by Pythagoras himself survives.",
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
    "republic",
    "Republic",
    "Plato",
    "English",
    "Prose",
    "Classical",
    "Philosophy",
    "Translated by Benjamin Jowett",
    "I went down yesterday to the Piraeus with Glaucon the son of Ariston, that I might offer up my prayers to the goddess.",
  ),
  w(
    "ethics",
    "Nicomachean Ethics",
    "Aristotle",
    "English",
    "Prose",
    "Classical",
    "Philosophy",
    "Translated by D. P. Chase, 1861",
    "Every art, and every science reduced to a teachable form, and in like manner every action and moral choice, aims at some good.",
  ),
  w(
    "aeneid",
    "Aeneid",
    "Virgil",
    "English",
    "Verse",
    "Roman",
    "Epic",
    "Translated by John Dryden, 1697",
    "Dryden’s Aeneid, from the storm that opens Book I to the death of Turnus.",
  ),
  w(
    "meditations",
    "Meditations",
    "Marcus Aurelius",
    "English",
    "Prose",
    "Imperial",
    "Philosophy",
    "Translated by George Long, 1862",
    "Of my grandfather Verus I have learned to be gentle and meek, and to refrain from all anger and passion.",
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
    "confessions",
    "Confessions",
    "Augustine",
    "English",
    "Prose",
    "Late antique",
    "Philosophy",
    "Translated by E. B. Pusey",
    "Great art Thou, O Lord, and greatly to be praised; great is Thy power, and Thy wisdom infinite.",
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
  w(
    "perpetual-peace",
    "Perpetual Peace",
    "Immanuel Kant",
    "English",
    "Prose",
    "Modern",
    "Philosophy",
    "Translated by Mary Campbell Smith",
    "A philosophical sketch of the articles on which a lasting peace between states would stand.",
  ),
  
  
  
  
  
  
  
  
  
  
  
  w("common-sense", "Common Sense", "Thomas Paine", "English", "Prose", "Modern", "Politics", "Philadelphia, 1776", "Of government in general, of monarchy, and of the present ability of America."),
  w("age-of-reason", "The Age of Reason", "Thomas Paine", "English", "Prose", "Modern", "Religion", "1794–1796", "The profession of faith, and the examination of the Old and New Testaments."),
  w("franklin", "Autobiography", "Benjamin Franklin", "English", "Prose", "Modern", "History", "The memoirs, first published in French in 1791", "From the candle-maker’s son to the public business of Philadelphia and London."),
  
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
