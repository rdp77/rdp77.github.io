import { tiktokCover } from "@/lib/data/tiktok";
import { proxyThumb } from "@/lib/thumb";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return proxyThumb("tiktok", (await params).id, tiktokCover);
}
