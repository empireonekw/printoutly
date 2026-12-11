import { NextResponse } from "next/server";
import { readState } from "@/lib/woocommerce";
import { upsertChannelStore } from "@/lib/stores";
import { db } from "@/lib/db";

/** WooCommerce posts the generated REST keys here after the seller clicks Approve. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { user_id?: string; consumer_key?: string; consumer_secret?: string } | null;
  const st = body?.user_id ? readState(body.user_id) : null;
  if (!st || !body?.consumer_key || !body.consumer_secret) return NextResponse.json({ error: "invalid" }, { status: 400 });
  if (!(await db.user.findUnique({ where: { id: st.u } }))) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const name = new URL(st.s).host.replace(/^www\./, "");
  await upsertChannelStore(st.u, "WOOCOMMERCE", st.s, name, { accessToken: body.consumer_key, refreshToken: body.consumer_secret });
  return NextResponse.json({ ok: true });
}
