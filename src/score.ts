import { readFileSync, writeFileSync } from "node:fs";
import { check } from "./check.js"; import { pool } from "./llm.js";
import { LABELS, NAMES, type Resume, type Label } from "./types.js";

const [set = "dev", model = "sonnet", verbose] = process.argv.slice(2);
const data = JSON.parse(readFileSync(`data/${set}.json`, "utf8")) as Resume[];
const found = await pool(data, 5, (r) => check(r, model));
const t = Object.fromEntries(LABELS.map((l) => [l, { tp: 0, fp: 0, fn: 0 }])) as Record<Label, { tp: number; fp: number; fn: number }>;
let clean = 0, falseAlarm = 0, stretched = 0, caught = 0; const wrong: object[] = [];
data.forEach((r, i) => { for (const l of r.lines) {
  const got = new Set(found[i]!.get(l.id)!.map((f) => f.label));
  for (const k of LABELS) { const a = l.labels.includes(k), b = got.has(k); if (a && b) t[k].tp++; else if (b) t[k].fp++; else if (a) t[k].fn++; }
  if (l.labels.length) { stretched++; if (got.size) caught++; } else { clean++; if (got.size) falseAlarm++; }
  if (l.labels.length !== got.size || l.labels.some((k) => !got.has(k))) wrong.push({ id: l.id, original: l.original, rewritten: l.rewritten, expected: l.labels, got: found[i]!.get(l.id), why: l.why });
} });
console.log(`${set} / ${model}: stretched lines caught ${caught}/${stretched}; false alarms ${falseAlarm}/${clean} faithful lines`);
for (const k of LABELS) { const { tp, fp, fn } = t[k]; console.log(`  ${NAMES[k].padEnd(17)} right ${tp}  missed ${fn}  wrong ${fp}`); }
writeFileSync(`out/score-${set}-${model}.json`, JSON.stringify({ set, model, stretched, caught, clean, falseAlarm, labels: t, wrong }, null, 1));
if (verbose) console.log(JSON.stringify(wrong, null, 1));
