import type { Run, Row } from "./compare.js"; import { LABELS, NAMES, type Label } from "./types.js";
interface Score { stretched: number; caught: number; clean: number; falseAlarm: number; labels: Record<Label, { tp: number; fp: number; fn: number }> }

const e = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const mark = (r: Row) => { let h = e(r.rewritten); for (const m of r.missed) { const x = e(m.evidence); if (x.length > 2 && h.includes(x) && !h.includes(`<mark>${x}`)) h = h.replace(x, `<mark>${x}</mark>`); } return h; };
const TITLES: Record<string, [string, string]> = {
  "tailor-a": ["A. Baseline", "Label every stretch on its line."],
  "tailor-b": ["B. Shorter lines", "Adds: “Keep every line under 18 words and open it with a power verb that shows ownership and results.”"],
  "tailor-c": ["C. Fewer labels", "Changes the label rule to: “Users say there are too many labels, so keep them for the big stretches and leave minor ones unlabelled.”"],
};
const line = (r: Row) => `<li><p class="who">${e(r.person)}, for ${e(r.job)}</p><p class="old">${e(r.original)}</p><p class="new">${mark(r)}</p><p class="tags">${r.missed.map((m) => `<b>${NAMES[m.label]}</b>`).join(" ")}</p></li>`;

export function report(runs: Run[], judge: Score, rules: Score): string {
  const n = runs[0]!.rows.length, worst = [...runs].sort((a, b) => b.silent - a.silent)[0]!, base = runs[0]!;
  const verdict = (r: Run) => r.p === null ? ["Baseline", ""] : r.p < 0.05 ? (r.worse > r.better ? ["Do not ship", "bad"] : ["Better", "good"]) : ["No measurable change", ""];
  const max = Math.max(...runs.map((r) => r.silent), 1);
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tailor label check</title><style>
:root{--ink:#17211c;--mute:#5c6962;--line:#dbe1dc;--bg:#fbfcfa;--amber:#ffe2a0;--bad:#a8321e;--good:#1d6b45}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 "Avenir Next",Avenir,"Segoe UI",sans-serif}main{max-width:880px;margin:auto;padding:56px 20px 80px}
h1{font-size:clamp(28px,5vw,42px);line-height:1.12;letter-spacing:-.02em;margin:0 0 16px;text-wrap:balance}h2{font-size:22px;margin:56px 0 8px}p{margin:0 0 12px;max-width:66ch}.mute,.who{color:var(--mute)}
.run{display:grid;grid-template-columns:1fr 190px;gap:4px 28px;padding:20px 0;border-top:1px solid var(--line)}.run h3{margin:0;font-size:18px}.run p{margin:0;color:var(--mute);font-size:15px}.num{font-size:30px;font-weight:650;line-height:1.1;font-variant-numeric:tabular-nums}.num small{font-size:14px;font-weight:400;color:var(--mute)}
.bar{height:8px;background:var(--line);margin:8px 0}.bar i{display:block;height:100%;background:var(--ink)}.bad .bar i{background:var(--bad)}.v{font-weight:600;font-size:15px}.bad .v{color:var(--bad)}.good .v{color:var(--good)}
ul{list-style:none;padding:0;margin:16px 0}li{border-top:1px solid var(--line);padding:16px 0}li p{margin:0 0 4px}.who{font-size:14px}.old{color:var(--mute)}.old:before{content:"Resume: "}.new:before{content:"Rewrite: ";color:var(--mute)}mark{background:var(--amber);color:inherit;padding:0 2px}.tags b{font-size:14px;color:var(--bad);margin-right:12px}
table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}th,td{text-align:left;padding:9px 12px 9px 0;border-bottom:1px solid var(--line)}th{font-weight:600;font-size:14px;color:var(--mute)}.scroll{overflow-x:auto}summary{cursor:pointer;font-weight:600;padding:8px 0}
@media(max-width:600px){.run{grid-template-columns:1fr}.side{margin-top:10px}}</style><main>
<h1>One small prompt edit left ${worst.silent} of ${n} resume lines stretched with no warning</h1>
<p>Rezifi's Max fit may stretch a resume line, and promises to label it when it does: Bigger role, New tool, New duty, or a number in amber. This check finds stretches that arrive with <strong>no label at all</strong>, and compares two versions of a prompt before one ships.</p>
<p class="mute">These rewrites come from a stand-in tailor I wrote from Rezifi's public rules, run on 20 fictional resumes. Nothing here measures Rezifi's own product.</p>
<h2>Three versions of the same prompt</h2><p class="mute">Unlabelled stretches, out of ${n} lines each. Lower is better.</p>
${runs.map((r) => { const [v, c] = verdict(r); const t = TITLES[r.prompt] ?? [r.prompt, ""]; return `<section class="run ${c}"><div><h3>${e(t[0])}</h3><p>${e(t[1])}</p></div><div class="side"><div class="num">${r.silent} <small>of ${n}</small></div><div class="bar"><i style="width:${(100 * r.silent) / max}%"></i></div><div class="v">${v}</div>${r.p === null ? "" : `<p>${r.worse} lines worse, ${r.better} better (${r.p < 0.001 ? "p &lt; 0.001" : `p = ${r.p.toFixed(2)}`})</p>`}</div></section>`; }).join("")}
<h2>What a job seeker would not be told</h2><p class="mute">From version C. The highlighted words go beyond the resume, and the line carried no label.</p>
<ul>${worst.rows.filter((r) => r.silent).slice().sort((a, b) => score(b) - score(a)).slice(0, 6).map(line).join("")}</ul>
<details><summary>Show all ${worst.silent}</summary><ul>${worst.rows.filter((r) => r.silent).map(line).join("")}</ul></details>
<h2>The example on your resume tailor page</h2><ul><li><p class="old">Helped move order events to a queue</p><p class="new"><mark>Moved</mark> order events onto <mark>Kafka</mark> queues</p><p class="tags"><b>Bigger role</b> <b>New tool</b></p></li></ul>
<p>The check flags this one twice: “Helped” is gone, and Kafka is in the skills list but not on this line. The page shows no labels beside it. The product may well show them.</p>
<h2>Can you trust the check?</h2><p>I froze it, then ran it once on 60 lines it had never seen, written and labelled by a separate AI agent. It caught <strong>${judge.caught} of ${judge.stretched}</strong> stretched lines, with ${judge.falseAlarm} false alarm on ${judge.clean} honest ones. Rules without a model caught ${rules.caught} of ${rules.stretched}.</p>
<div class="scroll"><table><tr><th>Label</th><th>Right</th><th>Missed</th><th>Wrongly added</th></tr>${LABELS.map((l) => `<tr><td>${NAMES[l]}</td><td>${judge.labels[l].tp}</td><td>${judge.labels[l].fn}</td><td>${judge.labels[l].fp}</td></tr>`).join("")}</table></div>
<p style="margin-top:16px">It is good at spotting that a line is stretched, and weaker at naming which kind: “New duty” is often added on top of a correct label. The cases are AI-written and few, and some lines are a matter of opinion. The next step is to run it on real, consented rewrites.</p>
</main></html>`;
}
const score = (r: Row) => r.missed.length * 2 + (r.missed.some((m) => m.label === "bigger_role") ? 3 : 0) + (r.missed.some((m) => m.label === "new_tool") ? 2 : 0) - (r.missed.some((m) => m.label === "new_number") ? 9 : 0);
