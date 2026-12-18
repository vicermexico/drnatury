import { type NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { guardRole } from "@/lib/auth/api-guard";

export async function GET(request: NextRequest) {
  const { error } = await guardRole("TERAPEUTA");
  if (error) return error;

  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json([]);

  const admin = createAdminClient();
  const { data, error: dbErr } = await admin
    .from("profiles")
    .select("id, name, phone, birth_date")
    .contains("roles", ["PACIENTE"])
    .or(`name.ilike.%${q}%,phone.ilike.%${q}%`)
    .is("deleted_at", null)
    .limit(15);

  if (dbErr) return NextResponse.json({ error: "DB_ERROR", message: dbErr.message }, { status: 500 });
  return NextResponse.json(data ?? []);
}
