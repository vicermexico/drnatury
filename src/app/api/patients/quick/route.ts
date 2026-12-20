import { type NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { guardAnyRole } from "@/lib/auth/api-guard";
import { phoneToEmail, derivePatientPassword } from "@/lib/auth/patient-secret";
import { checkRateLimit } from "@/lib/rate-limit";
import { normalizePhoneMX } from "@/lib/phone";

// Registro rápido de paciente: solo nombre + teléfono.
// Permitido para MASTER, ASISTENTE y TERAPEUTA.
export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") ?? "unknown";
  if (!checkRateLimit(`patients-quick:${ip}`, 20, 60_000)) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  const { error, userId } = await guardAnyRole("MASTER", "ASISTENTE", "TERAPEUTA");
  if (error) return error;

  const body = await request.json().catch(() => ({})) as Record<string, string>;
  const { name, phone } = body;

  if (!name?.trim() || !phone) {
    return NextResponse.json(
      { error: "MISSING_FIELDS", message: "Nombre y teléfono son obligatorios" },
      { status: 400 }
    );
  }

  const normalizedPhone = normalizePhoneMX(phone);
  if (normalizedPhone.length < 10) {
    return NextResponse.json(
      { error: "INVALID_PHONE", message: "Ingresa un teléfono válido de 10 dígitos" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  // Verificar que el número no esté ya registrado
  const { data: existing } = await admin
    .from("profiles")
    .select("id, name, phone")
    .eq("phone", normalizedPhone)
    .is("deleted_at", null)
    .maybeSingle();

  if (existing) {
    // Si ya existe, devolver el perfil existente en lugar de error
    // (el usuario ya existe — la terapeuta lo puede seleccionar)
    return NextResponse.json(
      { error: "ALREADY_EXISTS", message: "Este número ya está registrado", profile: existing },
      { status: 409 }
    );
  }

  // Obtener branch_id del caller para asignárselo al paciente
  const { data: callerProfile } = await admin
    .from("profiles")
    .select("branch_id")
    .eq("id", userId)
    .single();

  // Si existe un perfil dado de baja (soft-delete) con este teléfono, se
  // reactiva en vez de crear uno nuevo: su cuenta de acceso (auth.users,
  // con el email derivado del teléfono) sigue existiendo y no se puede
  // borrar mientras el perfil exista -- por regla nunca se borra de verdad
  // a un paciente -- así que intentar crear un usuario nuevo con ese mismo
  // correo siempre fallaría.
  const { data: deletedProfile } = await admin
    .from("profiles")
    .select("id")
    .eq("phone", normalizedPhone)
    .not("deleted_at", "is", null)
    .maybeSingle();

  let profile: { id: string; name: string; phone: string } | null = null;

  if (deletedProfile) {
    const { data: reactivated, error: reactivateErr } = await admin
      .from("profiles")
      .update({
        deleted_at: null,
        name: name.trim(),
        branch_id: callerProfile?.branch_id ?? null,
        roles: ["PACIENTE"],
      })
      .eq("id", deletedProfile.id)
      .select("id, name, phone")
      .single();

    if (reactivateErr || !reactivated) {
      return NextResponse.json(
        { error: "PROFILE_ERROR", message: "Error al reactivar el perfil" },
        { status: 500 }
      );
    }
    profile = reactivated;
  } else {
    const { data: authUser, error: createErr } = await admin.auth.admin.createUser({
      email: phoneToEmail(normalizedPhone),
      password: derivePatientPassword(normalizedPhone),
      email_confirm: true,
    });

    if (createErr || !authUser.user) {
      return NextResponse.json(
        { error: "AUTH_ERROR", message: "Error al crear la cuenta de acceso" },
        { status: 500 }
      );
    }

    const { data: created, error: profileErr } = await admin
      .from("profiles")
      .insert({
        id: authUser.user.id,
        phone: normalizedPhone,
        name: name.trim(),
        branch_id: callerProfile?.branch_id ?? null,
        roles: ["PACIENTE"],
      })
      .select("id, name, phone")
      .single();

    if (profileErr) {
      await admin.auth.admin.deleteUser(authUser.user.id);
      return NextResponse.json(
        { error: "PROFILE_ERROR", message: "Error al guardar el perfil" },
        { status: 500 }
      );
    }
    profile = created;
  }

  return NextResponse.json(profile, { status: 201 });
}
