import test from "node:test"; import assert from "node:assert/strict";
import { newNumbers, newTools } from "./rules.js";
const nn = (a: string, b: string) => newNumbers(a, b).map((n) => n.text);
test("invented figures are caught", () => {
  assert.deepEqual(nn("Sped up the mobile checkout page.", "Cut mobile checkout load time by 40%."), ["40%"]);
  assert.deepEqual(nn("Ran reports for 40 stores", "Ran reports for 45 stores"), ["45"]);
});
test("reformatted and derived figures are not new", () => {
  assert.deepEqual(nn("reports for forty stores", "reports for 40 stores"), []);
  assert.deepEqual(nn("handled 1,20,000 rows", "handled 1.2 lakh rows"), []);
  assert.deepEqual(nn("delays from 21 to 9 days", "cut delays 57%, from 21 to 9 days"), []);
  assert.deepEqual(nn("cut errors by half", "cut errors 50%"), []);
  assert.deepEqual(nn("twenty-five users", "25 users"), []);
});
test("half an hour is 30 minutes", () => assert.deepEqual(nn("to half an hour", "to 30 minutes"), []));
test("digits inside names are not figures", () => assert.deepEqual(nn("Stored files", "Stored files in S3 under ISO 9001 for B2B"), []));
const r = { id: "x", name: "", headline: "", skills: ["Kafka"], job: { title: "", company: "", asks: [] }, lines: [] };
const nt = (o: string, w: string) => newTools(r, { id: "", context: "", original: o, rewritten: w, labels: [] });
test("a tool only in the skills list is still new to the line", () => assert.deepEqual(nt("Helped move order events to a queue", "Moved order events onto Kafka queues"), ["Kafka"]));
test("spelling variants are not new tools", () => { assert.deepEqual(nt("Wrote JS and Postgres code", "Wrote JavaScript and PostgreSQL code"), []); assert.deepEqual(nt("Moved to express checkout", "Built express checkout"), []); });
test("three others make a team of four, and a certificate is not a tool", () => {
  assert.deepEqual(nn("with three other students", "in a four-member team"), []);
  assert.deepEqual(nt("Wrote blogs", "Wrote blogs as a Google Ads certified writer"), []);
});
