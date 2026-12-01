export type Subject = {
  code: string;
  name: string;
  description: string;
};

export type SubjectActionState = {
  status: "idle" | "success" | "error";
  message: string;
};

export const DEFAULT_SUBJECTS: Subject[] = [
  { code: "4024", name: "Mathematics", description: "Build confidence with number, algebra, geometry, and statistics." },
  { code: "5054", name: "Physics", description: "Explore forces, energy, waves, electricity, and matter." },
  { code: "5070", name: "Chemistry", description: "Study particles, reactions, acids, metals, and organic chemistry." },
  { code: "5090", name: "Biology", description: "Learn about cells, organisms, ecology, and human biology." },
  { code: "2210", name: "Computer Science", description: "Understand computational thinking, systems, and programming." },
  { code: "2281", name: "Economics", description: "Explore markets, choices, development, and the wider economy." },
];

export const SUBJECT_ACTION_INITIAL_STATE: SubjectActionState = {
  status: "idle",
  message: "",
};
