import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

/** One place that talks to a model. Swap this function to use another provider. Answers are saved, so a re-run is free and identical. */
export async function ask<T>(model: string, system: string, input: unknown, schema: object): Promise<T> {
  const body = JSON.stringify(input);
  const key = createHash("sha256").update([model, system, body, JSON.stringify(schema)].join("\0")).digest("hex").slice(0, 24);
  const file = `out/cache/${key}.json`;
  mkdirSync("out/cache", { recursive: true });
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8")) as T;
  let last: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try { const v = await call(model, system, body, schema); writeFileSync(file, JSON.stringify(v, null, 1)); return v as T; }
    catch (e) { last = e; }
  }
  throw last;
}

function call(model: string, system: string, body: string, schema: object): Promise<unknown> {
  return new Promise((ok, fail) => {
    const p = spawn("claude", ["-p", "--model", model, "--system-prompt", system, "--tools", "", "--setting-sources", "", "--strict-mcp-config", "--disable-slash-commands", "--no-session-persistence", "--output-format", "json", "--json-schema", JSON.stringify(schema)], { cwd: tmpdir() });
    let out = "", err = "";
    const timer = setTimeout(() => p.kill(), 150_000);
    p.stdout.on("data", (d) => (out += d)); p.stderr.on("data", (d) => (err += d));
    p.on("error", fail);
    p.on("close", () => {
      clearTimeout(timer);
      try {
        const r = JSON.parse(out);
        if (r.is_error || !r.structured_output) throw new Error(String(r.result ?? "no structured output").slice(0, 300));
        ok(r.structured_output);
      } catch (e) { fail(new Error(`model call failed: ${(e as Error).message} ${err.slice(0, 200)}`)); }
    });
    p.stdin.end(body);
  });
}

/** Run at most n at once, keeping order. */
export async function pool<A, B>(items: A[], n: number, f: (a: A) => Promise<B>): Promise<B[]> {
  const out = new Array<B>(items.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await f(items[k]!); } }));
  return out;
}
