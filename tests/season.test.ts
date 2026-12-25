import { expect, it } from "vitest";
import { getSeason, seasons } from "@/lib/season";

it.each([
  ["2026-12-17", null],
  ["2026-12-18", "christmas"],
  ["2026-12-25", "christmas"],
  ["2026-12-30", "christmas"],
  ["2026-12-31", "newYear"],
  ["2027-01-02", "newYear"],
  ["2027-01-03", null],
  ["2027-02-06", "lunarNewYear"],
  ["2027-02-20", "ramadan"],
  ["2027-03-10", "eid"],
  ["2027-03-20", null],
  ["2027-08-15", null],
  ["2027-08-17", "independence"],
  ["2027-08-18", null],
  ["2027-09-12", null],
  ["2027-09-13", "programmer"],
  ["2028-09-12", "programmer"],
  ["2027-10-28", null],
  ["2027-10-31", "halloween"],
  ["2027-11-01", null],
  // Eid meets a fixed event: it shows, and the fixed day itself is kept.
  ["2033-12-22", "christmas"],
  ["2033-12-23", "eid"],
  ["2033-12-25", "christmas"],
  ["2038-10-29", "eid"],
  ["2038-10-31", "halloween"],
])("getSeason %s is %s", (day, season) => {
  expect(getSeason(new Date(`${day}T12:00:00`))).toBe(season);
});

it("shows every event in every year", () => {
  for (let year = 2026; year <= 2050; year++) {
    const seen = new Set<string | null>();
    for (let d = new Date(year, 0, 1, 12); d.getFullYear() === year; d.setDate(d.getDate() + 1)) {
      seen.add(getSeason(d));
    }
    expect([year, ...seasons.filter((s) => !seen.has(s))]).toEqual([year]);
  }
});

// Official Lunar New Year dates, to catch Intl drifting from them.
it.each([
  "2026-02-17",
  "2027-02-06",
  "2028-01-26",
  "2029-02-13",
  "2030-02-03",
  "2031-01-23",
  "2032-02-11",
  "2033-01-31",
  "2034-02-19",
  "2035-02-08",
])("shows Lunar New Year on %s", (day) => {
  expect(getSeason(new Date(`${day}T12:00:00`))).toBe("lunarNewYear");
});
