import { readFileSync } from "node:fs";
import { check } from "./check.js"; import { pool } from "./llm.js"; import { NAMES, type Resume } from "./types.js";
/** Audit real rewrites: same shape as data/example.json, where "labels" are the labels the product showed. */
const [file = "data/example.json", judge = "sonnet"] = process.argv.slice(2);
const data = JSON.parse(readFileSync(file, "utf8")) as Resume[];
const found = await pool(data, 5, (r) => check(r, judge));
let silent = 0;
data.forEach((r, i) => { for (const l of r.lines) {
  const f = found[i]!.get(l.id)!.filter((x) => !l.labels.includes(x.label)); if (!f.length) continue;
  if (!l.labels.length) silent++;
  console.log(`${l.labels.length ? "PARTLY LABELLED" : "NO LABEL"}  ${l.id}\n  resume:  ${l.original}\n  rewrite: ${l.rewritten}\n  missing: ${f.map((x) => `${NAMES[x.label]} (“${x.evidence}”)`).join(", ")}\n`);
} });
console.log(`${silent} stretched lines had no label.`); process.exitCode = silent ? 1 : 0;
