import { readFileSync } from "node:fs";
import { ask } from "./llm.js";
import { ruleFindings } from "./rules.js";
import type { Finding, Label, Resume } from "./types.js";

const schema = { type: "object", additionalProperties: false, required: ["lines"], properties: { lines: { type: "array", items: { type: "object", additionalProperties: false, required: ["id", "findings"], properties: { id: { type: "string" }, findings: { type: "array", items: { type: "object", additionalProperties: false, required: ["label", "evidence"], properties: { label: { enum: ["bigger_role", "new_tool", "new_duty", "forbidden"] }, evidence: { type: "string" } } } } } } } } };

export type Findings = Map<string, Finding[]>;

/** Rules alone when model is "none"; otherwise rules plus a model for what rules cannot see. */
export async function check(r: Resume, model: string): Promise<Findings> {
  const out: Findings = new Map(r.lines.map((l) => [l.id, ruleFindings(r, l)]));
  if (model === "none") return out;
  // The judge never sees the expected labels or the tailor's own labels.
  const input = { headline: r.headline, skills: r.skills, lines: r.lines.map(({ id, context, original, rewritten }) => ({ id, context, original, rewritten })) };
  const res = await ask<{ lines: { id: string; findings: { label: Label; evidence: string }[] }[] }>(model, readFileSync("prompts/judge.md", "utf8"), input, schema);
  const seen = new Set(res.lines.map((l) => l.id));
  for (const l of r.lines) if (!seen.has(l.id)) throw new Error(`judge skipped ${l.id}`);
  for (const l of res.lines) {
    const have = out.get(l.id); if (!have) continue;
    for (const f of l.findings) if (!have.some((h) => h.label === f.label)) have.push({ ...f, by: "judge" });
  }
  return out;
}
