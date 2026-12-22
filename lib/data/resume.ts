import { cacheLife } from "next/cache";
import { reportError } from "@/lib/report";

const DRIVE_FILE = /^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)(?:[/?#]|$)/;

/**
 * The shortlink stays fixed while its Drive target changes with every new resume. It refuses to be
 * framed, so read where it points and return that file's embeddable preview. Null = not resolvable.
 */
export async function getResumeEmbed(shortlink: string): Promise<string | null> {
  "use cache";
  // Short, so a new resume shows up soon and a failed lookup is retried soon.
  cacheLife("minutes");
  try {
    const res = await fetch(shortlink, { redirect: "manual", signal: AbortSignal.timeout(5000) });
    const id = DRIVE_FILE.exec(res.headers.get("location") ?? "")?.[1];
    if (!id) throw new Error(`resume shortlink ${res.status}: no Drive file in redirect`);
    return `https://drive.google.com/file/d/${id}/preview`;
  } catch (err) {
    reportError("resume", err);
    return null;
  }
}
