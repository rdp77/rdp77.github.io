import { expect, it } from "vitest";
import { localCount, localDuration, localTerm } from "@/lib/i18n/format";

it.each([
  ["3 hrs 12 mins", "3 jam 12 menit"],
  ["1 hr 1 min", "1 jam 1 menit"],
  ["1,234 hrs 5 mins", "1.234 jam 5 menit"],
  ["45 secs", "45 detik"],
  ["—", "—"],
])("localDuration %s", (a, b) => {
  expect(localDuration(a, "id")).toBe(b);
  expect(localDuration(a, "en")).toBe(a);
});

it("localTerm falls back to the source text", () => {
  expect(localTerm("Mon", "id")).toBe("Sen");
  expect(localTerm("Mon", "en")).toBe("Mon");
  expect(localTerm("Debugging", "id")).toBe("Debugging");
  expect(localTerm("Brand New Category", "id")).toBe("Brand New Category");
  expect(localTerm("constructor", "id")).toBe("constructor");
});

it("localCount translates heatmap labels", () => {
  expect(localCount("3 contributions · 2026-12-01", "id")).toBe("3 kontribusi · 2026-12-01");
  expect(localCount("1 tx · 2026-12-01", "id")).toBe("1 transaksi · 2026-12-01");
  expect(localCount("2 txs · 2026-12-01", "en")).toBe("2 txs · 2026-12-01");
  expect(localCount("", "id")).toBe("");
});
