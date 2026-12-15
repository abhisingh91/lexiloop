// All user-facing mission copy lives here so it can be rebranded in one place.
export const MISSIONS = [
  { id: "meaning", title: "Recall", icon: "recall", blurb: "Read a definition and recall the word it describes." },
  { id: "relations", title: "Relations", icon: "relations", blurb: "Find a synonym or antonym for a target word." },
  { id: "sentence", title: "Context", icon: "sentence", blurb: "Write a natural sentence for a real-world scene." },
];

export const RELATIONS = [
  { value: "synonym", label: "Synonyms" },
  { value: "antonym", label: "Antonyms" },
];

export const DURATIONS = [
  { value: 60, label: "1 min" }, { value: 180, label: "3 min" },
  { value: 300, label: "5 min" }, { value: 600, label: "10 min" },
];

export const LEVEL_OPTIONS = {
  en: [{ value: "Mixed", label: "All levels" }, { value: "B1", label: "B1" }, { value: "B2", label: "B2" }, { value: "C1", label: "C1" }],
  hi: [{ value: "Mixed", label: "All levels" }, { value: "H1", label: "H1" }, { value: "H2", label: "H2" }, { value: "H3", label: "H3" }],
};

export const LANGUAGE_OPTIONS = [{ value: "en", label: "English" }, { value: "hi", label: "Hindi" }];
export const levelNames = (language) => language === "hi" ? ["H1", "H2", "H3"] : ["B1", "B2", "C1"];

export const engineMode = (mission, relation) => (mission === "relations" ? relation : mission);

export const modeLabel = (mode) =>
  ({ meaning: "Recall", synonym: "Synonyms", antonym: "Antonyms", sentence: "Context" })[mode] || mode;

export const PROMPTS = {
  meaning: { label: "Which word matches this definition?", placeholder: "Type the word…" },
  synonym: { label: "Give a synonym for", placeholder: "Type a synonym…" },
  antonym: { label: "Give an antonym for", placeholder: "Type an antonym…" },
  sentence: { label: "Write one natural sentence that fits the scene using", placeholder: "Write your sentence…" },
};
