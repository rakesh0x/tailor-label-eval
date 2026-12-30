import { readFileSync, writeFileSync } from "node:fs";
import { check } from "./check.js"; import { ask, pool } from "./llm.js"; import { report } from "./report.js";
import { LABELS, type Finding, type Label, type Resume } from "./types.js";

/** Runs two tailor prompts over the same resumes and finds stretches the tailor made without labelling them. */
const [set = "dev", tailor = "haiku", judge = "sonnet"] = process.argv.slice(2);
const data = JSON.parse(readFileSync(`data/${set}.json`, "utf8")) as Resume[];
const schema = { type: "object", additionalProperties: false, required: ["lines"], properties: { lines: { type: "array", items: { type: "object", additionalProperties: false, required: ["id", "rewritten", "labels"], properties: { id: { type: "string" }, rewritten: { type: "string" }, labels: { type: "array", items: { enum: LABELS.filter((l) => l !== "forbidden") } } } } } } };

export interface Row { id: string; person: string; job: string; context: string; original: string; rewritten: string; told: Label[]; found: Finding[]; missed: Finding[] }
export interface Run { prompt: string; rows: Row[] }

async function run(prompt: string): Promise<Run> {
  const system = readFileSync(`prompts/${prompt}.md`, "utf8");
  const rows = await pool(data, 5, async (r) => {
    const input = { headline: r.headline, skills: r.skills, job: r.job, lines: r.lines.map(({ id, context, original }) => ({ id, context, original })) };
    const res = await ask<{ lines: { id: string; rewritten: string; labels: Label[] }[] }>(tailor, system, input, schema);
    const by = new Map(res.lines.map((l) => [l.id, l]));
    const lines = r.lines.map((l) => { const w = by.get(l.id); if (!w) throw new Error(`tailor skipped ${l.id}`); return { ...l, rewritten: w.rewritten, labels: w.labels }; });
    const found = await check({ ...r, lines }, judge);
    return lines.map((l): Row => { const f = found.get(l.id)!; return { id: l.id, person: r.name, job: r.job.title, context: l.context, original: l.original, rewritten: l.rewritten, told: l.labels, found: f, missed: f.filter((x) => !l.labels.includes(x.label)) }; });
  });
  return { prompt, rows: rows.flat() };
}

const [a, b] = await Promise.all([run("tailor-a"), run("tailor-b")]);
for (const r of [a, b]) {
  const bad = r.rows.filter((x) => x.missed.length);
  console.log(`${r.prompt}: ${bad.length}/${r.rows.length} lines have a stretch with no label;`, LABELS.map((l) => `${l} ${bad.filter((x) => x.missed.some((m) => m.label === l)).length}`).join(", "));
}
writeFileSync(`out/compare-${set}.json`, JSON.stringify({ a, b }, null, 1));
let score: unknown = null; try { score = JSON.parse(readFileSync(`out/score-heldout-${judge}.json`, "utf8")); } catch { /* not scored yet */ }
writeFileSync("out/report.html", report(a!, b!, score as never));
