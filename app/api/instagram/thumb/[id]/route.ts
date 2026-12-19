import { instagramCover } from "@/lib/data/instagram";
import { proxyThumb } from "@/lib/thumb";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return proxyThumb("instagram", (await params).id, instagramCover);
}
