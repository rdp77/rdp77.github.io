export const seasons = [
  "christmas",
  "newYear",
  "lunarNewYear",
  "ramadan",
  "eid",
  "independence",
  "programmer",
  "halloween",
] as const;
export type Season = (typeof seasons)[number];

/** Month and day of `date` in another calendar, in the visitor's time zone. */
function monthDay(date: Date, calendar: string) {
  const parts = new Intl.DateTimeFormat(`en-u-ca-${calendar}`, {
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  return { month: get("month"), day: Number(get("day")) };
}

/** The active event for any year: nothing here depends on a list of yearly dates. */
export function getSeason(date: Date): Season | null {
  const md = (date.getMonth() + 1) * 100 + date.getDate();
  const hijri = monthDay(date, "islamic-umalqura");

  // The days themselves come first, then Eid, then the days around them. Eid moves through the
  // whole year, and would otherwise vanish behind Christmas in 2033 and Halloween in 2038.
  if (md === 1225) return "christmas";
  if (md === 1231 || md <= 102) return "newYear";
  if (md === 817) return "independence";
  if (md === 1031) return "halloween";
  if (hijri.month === "10" && hijri.day <= 3) return "eid";

  if (md >= 1218 && md <= 1230) return "christmas";
  if (md === 816) return "independence";
  if (md >= 1029 && md <= 1030) return "halloween";
  // Day 256 of the year: Sep 13, or Sep 12 in leap years.
  if (new Date(date.getFullYear(), 0, 256).toDateString() === date.toDateString()) {
    return "programmer";
  }

  // Starts on the eve: Intl can place the new moon a day late (2027: Feb 7, officially Feb 6).
  const tomorrow = new Date(date);
  tomorrow.setDate(date.getDate() + 1);
  const lunar = [date, tomorrow].map((d) => monthDay(d, "chinese"));
  if (lunar.some((l) => l.month === "1" && l.day <= 3)) return "lunarNewYear";

  // Last: it runs for a month, so shorter events that fall inside it win.
  return hijri.month === "9" ? "ramadan" : null;
}
