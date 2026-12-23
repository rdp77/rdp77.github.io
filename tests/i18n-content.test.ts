import { expect, it } from "vitest";
import { content } from "@/lib/i18n/content";
import { contentId } from "@/lib/i18n/content-id";
import { localDate } from "@/lib/i18n/format";
import { education, experience, story } from "@/lib/profile";
import { projects } from "@/lib/projects";

it("translates every described item, with no stale keys", () => {
  expect(Object.keys(contentId.projects).sort()).toEqual(projects.map((p) => p.name).sort());
  expect(Object.keys(contentId.experience).sort()).toEqual(experience.map((e) => e.company).sort());
  expect(Object.keys(contentId.education).sort()).toEqual(education.map((e) => e.school).sort());
  expect(contentId.story).toHaveLength(story.length);
});

it("replaces descriptions but keeps names and categories", () => {
  const id = content("id");
  expect(id.projects.map((p) => [p.name, p.category])).toEqual(
    projects.map((p) => [p.name, p.category]),
  );
  expect(id.projects[0].description).toBe(contentId.projects[projects[0].name]);
  expect(id.experience[0].description).toBe(contentId.experience[experience[0].company]);
  expect(content("en").projects).toEqual(projects);
});

it("localDate translates month names and Present", () => {
  expect(localDate("2022 – Present", "id")).toBe("2022 – Sekarang");
  expect(localDate("Oct 2017", "id")).toBe("Okt 2017");
  expect(localDate("Oct 2017", "en")).toBe("Oct 2017");
});

it("translates school levels everywhere they are shown", () => {
  expect(content("id").education.map((e) => e.degree)).toEqual(["Universitas", "SMK", "SMP", "SD"]);
  expect(content("en").education).toEqual(education);
});
