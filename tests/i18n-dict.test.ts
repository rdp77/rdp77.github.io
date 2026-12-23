import { expect, it } from "vitest";
import { en } from "@/lib/i18n/dict/en";
import { id } from "@/lib/i18n/dict/id";

const leaves = (o: unknown, p = ""): [string, unknown][] =>
  o && typeof o === "object"
    ? Object.entries(o).flatMap(([k, v]) => leaves(v, `${p}.${k}`))
    : [[p, o]];
const vars = (s: unknown) => (String(s).match(/\{\w+\}/g) ?? []).sort();

it("has the same keys and variables in both languages, and no empty text", () => {
  const a = leaves(en);
  const b = new Map(leaves(id));
  expect([...b.keys()].sort()).toEqual(a.map(([k]) => k).sort());
  for (const [k, v] of a) {
    expect(String(b.get(k)).trim(), k).not.toBe("");
    expect(vars(b.get(k)), k).toEqual(vars(v));
  }
});
