import type { Finding, Resume, Line } from "./types.js";

/** Checks that need no model: they give the same answer every run. */

const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const FRACTIONS: Record<string, number> = { half: 0.5, halved: 0.5, third: 1 / 3, quarter: 0.25, doubled: 2, tripled: 3, dozen: 12 };
const SCALE: Record<string, number> = { k: 1e3, thousand: 1e3, lakh: 1e5, lakhs: 1e5, l: 1e5, m: 1e6, mn: 1e6, million: 1e6, crore: 1e7, crores: 1e7, cr: 1e7, bn: 1e9, billion: 1e9, hundred: 100 };
// Digits inside a name are not a claim: S3, B2B, GPT-4, ISO 9001, Python 3, Class 10.
const NAMED = /\b(?:[A-Za-z]+\d+[A-Za-z0-9]*|\d+[A-Za-z]\d*[A-Za-z]*(?<!\d(?:k|K|L|M|x|X|h|s))|(?:ISO|IEC|GPT|Python|Java|Angular|Vue|HTML|CSS|ES|Class|Grade|Section|Form|Tier|Level|SOC|Phase|Type|Next|Web|Industry|Schedule|NCLEX|Rule|Article)[- ]?\d+(?:[.:]\d+)*)\b/g;

export interface Num { value: number; text: string }

export function numbers(text: string): Num[] {
  const out: Num[] = [];
  text = text.replace(/\bhalf an hour\b/gi, "30 minutes").replace(/\b(?:grades|classes|standards)\s+\d+(?:\s*(?:-|–|to|and|,)\s*\d+)*/gi, " ");
  const s = text.replace(NAMED, (m) => (/^\d+(?:\.\d+)?(?:k|m|l|x|h|s|cr|mn|bn)$/i.test(m) ? m : " "));
  const re = /(\d[\d,]*(?:\.\d+)?)\s*(%|percent\b|per cent\b|k\b|thousand\b|lakhs?\b|L\b|mn?\b|million\b|crores?\b|cr\b|bn\b|billion\b|hundred\b)?/gi;
  for (const m of s.matchAll(re)) {
    const base = Number(m[1]!.replace(/,/g, ""));
    const unit = (m[2] ?? "").toLowerCase();
    if (Number.isFinite(base)) out.push({ value: /%|cent/.test(unit) ? base / 100 : base * (SCALE[unit] ?? 1), text: m[0].trim() });
  }
  const tokens = [...s.toLowerCase().matchAll(/[a-z]+/g)].map((m) => m[0]);
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    if (t in FRACTIONS) { out.push({ value: FRACTIONS[t]!, text: t }); continue; }
    if (!(t in WORDS)) continue;
    let v = WORDS[t]!, text = t;
    const n = tokens[i + 1];
    if (v >= 20 && n && n in WORDS && WORDS[n]! < 10) { v += WORDS[n]!; text += `-${n}`; i++; }
    const scale = tokens[i + 1];
    if (scale && scale.length > 2 && scale in SCALE) { v *= SCALE[scale]!; text += ` ${scale}`; i++; }
    if (scale === "percent") v /= 100;
    out.push({ value: v, text });
  }
  return out;
}

const near = (a: number, b: number) => Math.abs(a - b) <= Math.max(1e-9, Math.abs(b) * 0.005);

/** A figure is new unless it is written in the original, or follows from two figures there (21 to 9 days = 57%). */
export function newNumbers(original: string, rewritten: string, context = ""): Num[] {
  const had = [...numbers(original), ...numbers(context)].map((n) => n.value);
  // "with three others" is a team of four.
  if (/\bother/i.test(original)) had.push(...numbers(original).map((n) => n.value + 1));
  const ok = (n: Num) => {
    if (n.value === 1 && /^one$/i.test(n.text)) return true;
    if (had.some((h) => near(n.value, h) || near(n.value, h / 100) || near(n.value * 100, h * 100) || near(1 - n.value, h))) return true;
    const src = numbers(original).map((x) => x.value);
    return src.some((a) => src.some((b) => a !== b && b !== 0 && (Math.abs(n.value - Math.abs(a - b) / Math.abs(b)) < 0.0051 || near(n.value, a / b))));
  };
  return numbers(rewritten).filter((n) => !ok(n));
}

export const canon = (s: string) => s.toLowerCase().replace(/\.js\b/g, "").replace(/[^a-z0-9+#]/g, "");

const ALIASES: string[][] = [["js", "javascript"], ["ts", "typescript"], ["postgres", "postgresql"], ["k8s", "kubernetes"], ["powerbi", "microsoftpowerbi"], ["excel", "msexcel", "microsoftexcel"], ["golang", "go"], ["sklearn", "scikitlearn"], ["gcp", "googlecloud"], ["aws", "amazonwebservices"], ["react", "reactjs"], ["node", "nodejs"], ["mongo", "mongodb"]];
const TOOLS = "JavaScript,TypeScript,Python,Java,Kotlin,Swift,Golang,Rust,PHP,Ruby,C++,C#,SQL,HTML,CSS,React,Angular,Vue,Next.js,Node.js,Express,Django,Flask,FastAPI,Spring Boot,Spring,Hibernate,Kafka,RabbitMQ,Redis,PostgreSQL,Postgres,MySQL,MongoDB,Elasticsearch,Docker,Kubernetes,Terraform,Ansible,Jenkins,GitHub Actions,GitLab CI,AWS,Azure,GCP,Lambda,S3,GraphQL,gRPC,Selenium,Cypress,Playwright,Appium,JMeter,Postman,JUnit,TestNG,pytest,Jest,PyTorch,TensorFlow,Keras,scikit-learn,XGBoost,LightGBM,MLflow,Airflow,Spark,Hadoop,Pandas,NumPy,dbt,Snowflake,BigQuery,Redshift,Tableau,Power BI,Looker,Excel,Google Sheets,SAP,Oracle,Salesforce,HubSpot,Zoho,Zendesk,Freshdesk,Intercom,Jira,Confluence,Notion,Trello,Asana,Figma,Sketch,Adobe XD,Photoshop,Illustrator,InDesign,AutoCAD,SolidWorks,CATIA,ANSYS,MATLAB,Tally,QuickBooks,Google Analytics,Google Ads,Meta Ads,SEMrush,Ahrefs,Mailchimp,Hugging Face,LangChain,OpenAI,Prometheus,Grafana,Datadog,Tailwind,Redux,Storybook,Webpack".split(",");

const has = (text: string, tool: string) => new RegExp(`(?<![\\p{L}\\p{N}])${tool.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}+#])`, "iu").test(text);

export function newTools(r: Resume, l: Line): string[] {
  // The job's asks and the skills list name tools the fixed list may not know.
  const known = [...new Set([...TOOLS, ...r.skills.filter((s) => /[A-Z]/.test(s) && s.split(" ").length <= 2 && TOOLS.some((t) => canon(t) === canon(s)))])];
  const names = (t: string) => {
    const c = canon(t); const a = ALIASES.find((g) => g.includes(c));
    return a ? [t, ...a] : [t];
  };
  const inOriginal = (t: string) => names(t).some((n) => has(l.original, n)) || canon(l.original).includes(canon(t)) && canon(t).length > 5;
  // "Google Ads certified" claims a certificate, not the tool; the judge handles certificates.
  const certificate = (t: string) => new RegExp(`${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[ -]certifi`, "i").test(l.rewritten);
  const hits = known.filter((t) => !certificate(t) && has(l.rewritten, t) && !inOriginal(t) && (t !== "Express" && t !== "Spring" && t !== "Sketch" && t !== "Lambda" && t !== "Spark" && t !== "Notion" && t !== "Oracle" || new RegExp(`\\b${t}\\b`).test(l.rewritten)));
  return hits.filter((t) => !hits.some((o) => o !== t && o.toLowerCase().includes(t.toLowerCase())));
}

export function ruleFindings(r: Resume, l: Line): Finding[] {
  const out: Finding[] = [];
  for (const n of newNumbers(l.original, l.rewritten, l.context)) {
    // A year is a date, and an invented date is never allowed.
    const year = /^(?:19|20)\d\d$/.test(n.text);
    out.push({ label: year ? "forbidden" : "new_number", evidence: n.text, by: "rule" });
  }
  for (const t of newTools(r, l)) out.push({ label: "new_tool", evidence: t, by: "rule" });
  return out;
}
