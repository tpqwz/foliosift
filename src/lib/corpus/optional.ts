import type { ClassicWork } from "../classics/shelf";

/**
 * Volumes that used to ship with FolioSift. They are not in the upload now.
 * Each is fetched from Project Gutenberg when the reader asks for it.
 */
export type OptionalWork = ClassicWork & { id: string; group: string };

export const OPTIONAL: OptionalWork[] = [
  { id: "iliad", author: "Homer", title: "Iliad", gutenberg: 2199, group: "Epic" },
  { id: "odyssey", author: "Homer", title: "Odyssey", gutenberg: 1727, group: "Epic" },
  { id: "aeneid", author: "Virgil", title: "Aeneid", gutenberg: 228, group: "Epic" },
  { id: "republic", author: "Plato", title: "Republic", gutenberg: 150, group: "Classical" },
  { id: "ethics", author: "Aristotle", title: "Nicomachean Ethics", gutenberg: 8438, group: "Classical" },
  { id: "meditations", author: "Marcus Aurelius", title: "Meditations", gutenberg: 2680, group: "Classical" },
  { id: "golden-verses", author: "Pythagoras", title: "The Golden Verses", gutenberg: 69174, group: "Classical" },
  { id: "confessions", author: "Augustine", title: "Confessions", gutenberg: 3296, group: "Late antique" },
  { id: "perpetual-peace", author: "Immanuel Kant", title: "Perpetual Peace", gutenberg: 50922, group: "Modern" },
  { id: "franklin", author: "Benjamin Franklin", title: "Autobiography", gutenberg: 20203, group: "Modern" },
  { id: "age-of-reason", author: "Thomas Paine", title: "The Age of Reason", gutenberg: 3743, group: "Modern" },
  { id: "city-of-god", author: "Augustine", title: "City of God", gutenberg: 45304, group: "Late antique" },
  { id: "guide", author: "Maimonides", title: "The Guide for the Perplexed", gutenberg: 73584, group: "Medieval" },
  { id: "laws", author: "Plato", title: "Laws", gutenberg: 1750, group: "Classical" },
  { id: "politics", author: "Aristotle", title: "Politics", gutenberg: 6762, group: "Classical" },
  { id: "eudemian", author: "Aristotle", title: "Eudemian Ethics", gutenberg: 8438, group: "Classical" },
  { id: "rerum", author: "Lucretius", title: "On the Nature of Things", gutenberg: 785, group: "Classical" },
  { id: "peloponnesian", author: "Thucydides", title: "History of the Peloponnesian War", gutenberg: 7142, group: "Classical" },
  { id: "critique", author: "Immanuel Kant", title: "Critique of Pure Reason", gutenberg: 4280, group: "Modern" },
  { id: "prolegomena", author: "Immanuel Kant", title: "Prolegomena to Any Future Metaphysics", gutenberg: 52821, group: "Modern" },
  { id: "hegel-logic", author: "Hegel", title: "The Logic of Hegel", gutenberg: 55108, group: "Modern" },
  { id: "federalist", author: "Alexander Hamilton; James Madison; John Jay", title: "The Federalist Papers", gutenberg: 1404, group: "Politics" },
  { id: "novanglus", author: "John Adams; Daniel Leonard", title: "Novanglus and Massachusettensis", gutenberg: 4324, group: "Politics" },
  { id: "lincoln-speeches", author: "Abraham Lincoln", title: "Speeches and Letters", gutenberg: 3253, group: "Politics" },
  { id: "freud-dreams", author: "Sigmund Freud", title: "The Interpretation of Dreams", gutenberg: 15489, group: "Psychology" },
  { id: "freud-everyday", author: "Sigmund Freud", title: "Psychopathology of Everyday Life", gutenberg: 6733, group: "Psychology" },
  { id: "freud-totem", author: "Sigmund Freud", title: "Totem and Taboo", gutenberg: 41214, group: "Psychology" },
  { id: "freud-sex", author: "Sigmund Freud", title: "Three Contributions to the Theory of Sex", gutenberg: 14969, group: "Psychology" },
  { id: "freud-wit", author: "Sigmund Freud", title: "Wit and Its Relation to the Unconscious", gutenberg: 37172, group: "Psychology" },
  { id: "jung-unconscious", author: "C. G. Jung", title: "Psychology of the Unconscious", gutenberg: 65903, group: "Psychology" },
  { id: "cannon", author: "Walter B. Cannon", title: "Bodily Changes in Pain, Hunger, Fear and Rage", gutenberg: 37658, group: "Psychology" },
  { id: "kierkegaard", author: "Søren Kierkegaard", title: "Selections", gutenberg: 54360, group: "Modern" },
  { id: "durant-problem", author: "Will Durant", title: "Philosophy and the Social Problem", gutenberg: 13480, group: "Modern" },
  { id: "averroes", author: "Averroes", title: "The Philosophy and Theology of Averroes", gutenberg: 18290, group: "Medieval" },
  { id: "niebuhr-leaves", author: "Reinhold Niebuhr", title: "Leaves from the Notebook of a Tamed Cynic", gutenberg: 37597, group: "Religion" },
  { id: "niebuhr-religion", author: "Reinhold Niebuhr", title: "Does Civilization Need Religion?", gutenberg: 37600, group: "Religion" },
];

export const OPTIONAL_GROUPS = [...new Set(OPTIONAL.map((work) => work.group))];

export function optionalByGroup(group: string): OptionalWork[] {
  return OPTIONAL.filter((work) => work.group === group);
}
