import { CoupleError, create, join, peek, setMeta, signal, sync } from "@/lib/server/couple";

export const dynamic = "force-dynamic";

/** Sky for Two: create a couple's sky, join it with the code, and keep both planes in sync. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return Response.json({ ok: false, err: "bad-request" }, { status: 400 });
  try {
    switch (body.act) {
      case "create":
        return Response.json(await create(body));
      case "join":
        return Response.json(await join(body));
      case "sync":
        return Response.json(await sync(body));
      case "sig":
        return Response.json(await signal(body));
      case "meta":
        return Response.json(await setMeta(body));
      case "peek":
        return Response.json(await peek(body.code));
      default:
        return Response.json({ ok: false, err: "bad-act" }, { status: 400 });
    }
  } catch (e) {
    if (e instanceof CoupleError) return Response.json({ ok: false, err: e.code }, { status: e.status });
    return Response.json({ ok: false, err: "busy" }, { status: 503 });
  }
}
