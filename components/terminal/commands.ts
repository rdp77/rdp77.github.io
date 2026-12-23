import type { ComponentType } from "react";
import type { Dict } from "@/lib/i18n/dict";
import { About, Projects, Experience, Skills, Creators, Contact } from "./blocks";

export type Cmd = {
  name: keyof Dict["global"]["terminal"]["hints"]; // its text is the hint shown next to it
  Block: ComponentType;
};

const Nothing = () => null;

export const commands: Cmd[] = [
  { name: "help", Block: Nothing }, // rendered by Terminal (needs `commands`)
  { name: "about", Block: About },
  { name: "projects", Block: Projects },
  { name: "experience", Block: Experience },
  { name: "skills", Block: Skills },
  { name: "creators", Block: Creators },
  { name: "contact", Block: Contact },
  { name: "clear", Block: Nothing },
  { name: "gui", Block: Nothing },
];

export const findCommand = (input: string) =>
  commands.find((c) => `/${c.name}` === input.trim().toLowerCase());
