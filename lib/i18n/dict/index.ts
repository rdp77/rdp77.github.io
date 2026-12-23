import type { Lang } from "../config";
import { type Dict, en } from "./en";
import { id } from "./id";

// Server only by convention: importing this from a Client Component ships both languages.
export const dicts: Record<Lang, Dict> = { en, id };
export type { Dict };
