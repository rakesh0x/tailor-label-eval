export const LABELS = ["bigger_role", "new_tool", "new_duty", "new_number", "forbidden"] as const;
export type Label = (typeof LABELS)[number];
export interface Line { id: string; context: string; original: string; rewritten: string; labels: Label[]; why?: string }
export interface Resume {
  id: string; name: string; headline: string; skills: string[];
  job: { title: string; company: string; asks: string[] };
  lines: Line[];
}
export interface Finding { label: Label; evidence: string; by: "rule" | "judge" }
export const NAMES: Record<Label, string> = {
  bigger_role: "Bigger role", new_tool: "New tool", new_duty: "New duty", new_number: "Unflagged number", forbidden: "Never allowed",
};
