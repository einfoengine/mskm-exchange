import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { denyIfNotAdmin } from "@/lib/auth";
import { validateRows } from "@/lib/currency";
import { getCurrencies, saveCurrencies } from "@/lib/db";

export async function PUT(req: Request) {
  const denied = await denyIfNotAdmin();
  if (denied) return denied;

  const body = (await req.json().catch(() => null)) as { rows?: unknown } | null;
  if (!Array.isArray(body?.rows)) {
    return NextResponse.json({ error: "Expected { rows: [...] }" }, { status: 400 });
  }

  const { rows, errors } = validateRows(body.rows);
  if (errors.length) return NextResponse.json({ error: errors.join("\n") }, { status: 422 });
  if (rows.length === 0) return NextResponse.json({ error: "Add at least one currency" }, { status: 422 });

  await saveCurrencies(rows, "admin");
  revalidatePath("/");
  return NextResponse.json({ currencies: await getCurrencies() });
}
