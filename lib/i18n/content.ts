import { education, experience, profile, story } from "@/lib/profile";
import { projects } from "@/lib/projects";
import type { Lang } from "./config";
import { contentId } from "./content-id";

const en = { tagline: profile.tagline, story, experience, education, projects };

const id: typeof en = {
  tagline: contentId.tagline,
  story: contentId.story,
  experience: experience.map((e) => ({
    ...e,
    description: contentId.experience[e.company] ?? e.description,
  })),
  education: education.map((e) => ({
    ...e,
    degree: contentId.degrees[e.degree] ?? e.degree,
    description: contentId.education[e.school] ?? e.description,
  })),
  projects: projects.map((p) => ({
    ...p,
    description: contentId.projects[p.name] ?? p.description,
  })),
};

/** Profile and project prose in one language. Names, job titles and categories stay as they are. */
export const content = (lang: Lang) => (lang === "id" ? id : en);
