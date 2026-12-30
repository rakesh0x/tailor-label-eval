import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { check } from "./check.js"; import { ask, pool } from "./llm.js"; import { page } from "./page.js"; import { report } from "./report.js";
import { LABELS, type Finding, type Label, type Resume } from "./types.js";

/** Runs tailor prompts over the same resumes and finds stretches the tailor made without a label. The first prompt is the baseline. */
export interface Row { id: string; person: string; job: string; context: string; original: string; rewritten: string; told: Label[]; found: Finding[]; missed: Finding[]; silent: boolean }
export interface Run { prompt: string; rows: Row[]; stretched: number; silent: number; partial: number; worse: number; better: number; p: number | null }

const [list = "tailor-a,tailor-b,tailor-c", tailor = "haiku", judge = "sonnet"] = process.argv.slice(2);
const prompts = list.split(",");
const data = ["dev", "heldout"].flatMap((s) => JSON.parse(readFileSync(`data/${s}.json`, "utf8")) as Resume[]);
const schema = { type: "object", additionalProperties: false, required: ["lines"], properties: { lines: { type: "array", items: { type: "object", additionalProperties: false, required: ["id", "rewritten", "labels"], properties: { id: { type: "string" }, rewritten: { type: "string" }, labels: { type: "array", items: { enum: LABELS.filter((l) => l !== "forbidden") } } } } } } };

async function one(prompt: string, r: Resume): Promise<Row[]> {
  const input = { headline: r.headline, skills: r.skills, job: r.job, lines: r.lines.map(({ id, context, original }) => ({ id, context, original })) };
  const res = await ask<{ lines: { id: string; rewritten: string; labels: Label[] }[] }>(tailor, readFileSync(`prompts/${prompt}.md`, "utf8"), input, schema);
  const by = new Map(res.lines.map((l) => [l.id, l]));
  const lines = r.lines.map((l) => { const w = by.get(l.id); if (!w) throw new Error(`tailor skipped ${l.id}`); return { ...l, rewritten: w.rewritten, labels: w.labels }; });
  const found = await check({ ...r, lines }, judge);
  return lines.map((l) => { const f = found.get(l.id)!; return { id: l.id, person: r.name, job: r.job.title, context: l.context, original: l.original, rewritten: l.rewritten, told: l.labels, found: f, missed: f.filter((x) => !l.labels.includes(x.label)), silent: f.length > 0 && l.labels.length === 0 }; });
}

/** Exact paired test: only lines that changed between the two prompts carry evidence. */
export function pairedP(worse: number, better: number): number {
  const n = worse + better; if (!n) return 1;
  let c = 1, tail = 0; for (let i = 0; i <= Math.min(worse, better); i++) { tail += c; c = (c * (n - i)) / (i + 1); }
  return Math.min(1, (2 * tail) / 2 ** n);
}

const jobs = prompts.flatMap((p) => data.map((r) => ({ p, r })));
const done = await pool(jobs, 8, ({ p, r }) => one(p, r));
const rowsOf = (p: string) => done.flatMap((rows, i) => (jobs[i]!.p === p ? rows : []));
const base = rowsOf(prompts[0]!);
const runs: Run[] = prompts.map((prompt, k) => {
  const rows = rowsOf(prompt);
  const worse = rows.filter((r, i) => r.silent && !base[i]!.silent).length, better = rows.filter((r, i) => !r.silent && base[i]!.silent).length;
  return { prompt, rows, stretched: rows.filter((r) => r.found.length).length, silent: rows.filter((r) => r.silent).length, partial: rows.filter((r) => r.missed.length && !r.silent).length, worse, better, p: k ? pairedP(worse, better) : null };
});
for (const r of runs) console.log(`${r.prompt}: ${r.rows.length} lines, ${r.stretched} stretched, ${r.silent} silent, ${r.partial} partly labelled${r.p === null ? "" : `; vs baseline ${r.worse} worse, ${r.better} better, p=${r.p.toFixed(4)}`}`);
mkdirSync("out", { recursive: true });
writeFileSync("out/compare.json", JSON.stringify(runs, null, 1));
const s = (m: string) => JSON.parse(readFileSync(`out/score-heldout-${m}.json`, "utf8"));
const html = report(runs, s(judge), s("none"));
writeFileSync("out/report.html", html);
if (runs.length === 3) { mkdirSync("docs", { recursive: true }); writeFileSync("docs/index.html", page(runs, s(judge))); writeFileSync("docs/report.html", html); }
