import { idFrom } from "@/lib/server/auth";
import { presence } from "@/lib/server/game";

export const dynamic = "force-dynamic";

/** Live positions in Roam: post yours, get everyone else in the same place. */
export async function POST(req: Request) {
  const id = idFrom(req);
  if (!id) return Response.json({ ok: false, err: "auth" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body) return Response.json({ ok: false }, { status: 400 });
  try {
    return Response.json(await presence(id, body));
  } catch {
    return Response.json({ ok: false, err: "busy" }, { status: 503 });
  }
}
