export type Subject = "math" | "english";

export type Grade = "e" | "j1" | "j2" | "j3";

export type Choice = {
  id: string;
  text: string;
};

export type Resource =
  | { kind: "link"; url: string; label: string }
  | { kind: "steps"; steps: [string, string, string] };

export type Unit = {
  id: string;
  subject: Subject;
  grade: Grade;
  field: string;
  name: string;
  summary: string;
  prerequisiteId: string | null;
  question: string;
  choices: [Choice, Choice, Choice];
  correctChoiceId: string;
  explanation: string;
  resource: Resource;
};

export type Diagnosis =
  | {
      status: "clear";
      selectedUnitId: string;
      startUnitId: null;
      pathIds: [];
      foundationOkId: null;
    }
  | {
      status: "restudy";
      selectedUnitId: string;
      startUnitId: string;
      pathIds: string[];
      foundationOkId: string | null;
    };

export type Phase =
  | {
      type: "question";
      originId: string;
      currentId: string;
      wrongIds: string[];
    }
  | {
      type: "feedback";
      originId: string;
      currentId: string;
      wrongIds: string[];
      nextId: string | null;
    }
  | { type: "result"; result: Diagnosis };

export type SavedResult = {
  selectedUnitId: string;
  selectedUnitName: string;
  subject: Subject;
  startUnitId: string | null;
  startUnitName: string | null;
  path: { id: string; name: string }[];
  status: "clear" | "restudy";
  savedAt: string;
};
