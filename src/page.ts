import type { Run } from "./compare.js"; import { NAMES, type Label } from "./types.js";
interface Score { stretched: number; caught: number; clean: number; falseAlarm: number }

/** The page a visitor opens: one resume at a time, as the job seeker would see it. */
export function page(runs: Run[], score: Score): string {
  const data = runs.map((r) => ({ silent: r.silent, rows: r.rows.map((x) => ({ key: x.id.split("-")[0], who: x.person, job: x.job, old: x.original, now: x.rewritten, told: x.told, missed: x.silent ? x.missed.map((m) => [m.label, m.evidence]) : [] })) }));
  const names: Record<Label, string> = { ...NAMES, new_number: "Check this number" };
  const json = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>What did the resume tailor not tell you?</title><meta name="description" content="One small prompt edit, and stretched resume lines reach the job seeker with no warning.">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 4'><path fill='%23ffd978' d='M0 0h4v4H0z'/></svg>"><style>
:root{--ink:#1b2420;--mute:#59665f;--line:#d9e0da;--bg:#fbfcfa;--amber:#ffd978;--bad:#a8321e}*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 "Avenir Next",Avenir,"Segoe UI",sans-serif}main{max-width:860px;margin:auto;padding:48px 20px 64px}
h1{font-size:clamp(28px,5vw,44px);line-height:1.1;letter-spacing:-.02em;margin:0 0 14px;max-width:20ch}h2{font-size:22px;margin:56px 0 8px}p{margin:0 0 12px;max-width:66ch}.mute{color:var(--mute)}
fieldset{border:0;padding:0;margin:28px 0 0}legend{font-weight:600;margin-bottom:8px;padding:0}.opts{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.opts label{border:1px solid var(--line);background:#fff;border-radius:8px;padding:14px;cursor:pointer;display:block}.opts label:has(:checked){border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}.opts b{display:inline}.opts span{display:block;margin-top:4px;font-size:14px;color:var(--mute)}.opts input{accent-color:var(--ink);margin:0 6px 0 0}
.bar{display:flex;flex-wrap:wrap;gap:14px 24px;align-items:end;margin:24px 0 0}select,button{font:inherit;color:inherit;background:#fff;border:1px solid #98a49c;border-radius:8px;padding:9px 12px;max-width:100%}.bar label{min-width:0;max-width:100%}.bar select{display:block;width:100%;margin-top:4px}#reveal{background:var(--ink);color:#fff;border-color:var(--ink);font-weight:600;cursor:pointer;padding:9px 18px}
:focus-visible{outline:3px solid #2867c7;outline-offset:2px}#count{margin:18px 0 0;font-weight:600;min-height:25px}ol{list-style:none;padding:0;margin:14px 0 0}li{border-top:1px solid var(--line);padding:16px 0}li p{margin:0 0 4px}.old{color:var(--mute);font-size:15px}.now{font-size:18px;line-height:1.45}
.tags{display:flex;flex-wrap:wrap;gap:8px;min-height:27px;font-size:14px}.told{background:#e7ece8;border-radius:4px;padding:2px 8px}.hid{color:var(--bad);font-weight:600;padding:2px 0}mark{background:var(--amber);color:inherit;padding:0 2px}a{color:inherit}footer{margin-top:56px;padding-top:18px;border-top:1px solid var(--line);font-size:14px;color:var(--mute)}
@media(max-width:680px){.opts{grid-template-columns:1fr}}</style></head><body><main>
<h1>What did the resume tailor not tell you?</h1>
<p>Rezifi's Max fit may stretch a line, and promises to label it when it does. This demo shows how one small prompt edit can break that promise, and how a check catches it before it ships.</p>
<p class="mute">The tailor here is a stand-in I wrote from Rezifi's public rules, and the people are fictional. It doesn't measure Rezifi's own product.</p>
<fieldset><legend>Choose a prompt version</legend><div class="opts">
<label><input type="radio" name="v" value="0"><b>Original</b><span>“Label every stretch on its line.”</span></label>
<label><input type="radio" name="v" value="1"><b>Shorter lines</b><span>Adds “Keep every line under 18 words…”</span></label>
<label><input type="radio" name="v" value="2" checked><b>Fewer labels</b><span>“Users say there are too many labels, so… leave minor ones unlabelled.”</span></label></div></fieldset>
<div class="bar"><label>Resume <select id="who"></select></label><button id="reveal" aria-pressed="false">Show what wasn't labelled</button></div>
<p id="count" aria-live="polite"></p><ol id="lines"></ol>
<h2>Across all 20 resumes</h2><p>Stretched lines with no label, out of ${runs[0]!.rows.length}: <strong>${runs[0]!.silent}</strong> with the original prompt, <strong>${runs[1]!.silent}</strong> with shorter lines, <strong>${runs[2]!.silent}</strong> with fewer labels. Only the last change is clearly worse than the original.</p>
<h2>Can you trust the check?</h2><p>On 60 test lines it had never seen, it caught ${score.caught} of ${score.stretched} stretched lines, with ${score.falseAlarm} false alarm on ${score.clean} honest ones. AI agents wrote and labelled those lines, and some are a matter of opinion. <a href="report.html">Read the full report</a>.</p>
<h2>How a team would use it</h2><p>Run it on every prompt change. If more stretched lines arrive without a label, the change doesn't ship. The next step is to run it on real rewrites, with users' consent.</p>
<footer>Built by Rakesh as an independent demo. Not affiliated with Rezifi. <a href="https://github.com/rakesh0x/tailor-label-eval">Code and test cases</a></footer>
</main><script>
const RUNS=${json(data)},NAMES=${json(names)},$=(i)=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
let open=false;const people=[...new Map(RUNS[0].rows.map(r=>[r.key,r.who+", for "+r.job]))];
people.forEach(([w,j])=>{const o=el("option","",j);o.value=w;$("who").append(o)});
const run=()=>RUNS[document.querySelector("[name=v]:checked").value];
$("who").value=people.map(([w])=>[w,RUNS[2].rows.filter(r=>r.key===w&&r.missed.length).length]).sort((a,b)=>b[1]-a[1])[0][0];
function text(r){const p=el("p","now"),spans=[];if(open)for(const [,ev] of r.missed){const i=r.now.indexOf(ev);if(i>=0&&!spans.some(([a,b])=>i<b&&i+ev.length>a))spans.push([i,i+ev.length])}spans.sort((a,b)=>a[0]-b[0]);let at=0;for(const [a,b] of spans){p.append(r.now.slice(at,a),el("mark","",r.now.slice(a,b)));at=b}p.append(r.now.slice(at));return p}
function draw(){const rows=run().rows.filter(r=>r.key===$("who").value),n=rows.filter(r=>r.missed.length).length;
$("lines").replaceChildren(...rows.map(r=>{const li=el("li"),t=el("p","tags");for(const l of r.told)t.append(el("span","told",NAMES[l]));if(open)for(const l of new Set(r.missed.map(m=>m[0])))t.append(el("span","hid","Not labelled: "+NAMES[l]));li.append(el("p","old","Resume: "+r.old),text(r),t);return li}));
$("count").textContent=open?(n?n+" of "+rows.length+" lines were stretched with no warning.":"Every stretched line here carried a label."):"This is what the job seeker sees.";
$("reveal").textContent=open?"Hide it again":"Show what wasn't labelled";$("reveal").setAttribute("aria-pressed",open)}
$("reveal").onclick=()=>{open=!open;draw()};$("who").onchange=draw;document.querySelectorAll("[name=v]").forEach(i=>i.onchange=draw);draw();
</script></body></html>`;
}
