import { type NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createRouteClient } from "@/lib/supabase/route-handler";
import { derivePatientPassword, phoneToEmail } from "@/lib/auth/patient-secret";
import { getRolePath } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { normalizePhoneMX } from "@/lib/phone";
export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") ?? "unknown";
  if (!checkRateLimit(`register:${ip}`, 5, 60_000)) {
    return NextResponse.json(
      { error: "RATE_LIMITED", message: "Demasiados intentos. Espera un momento." },
      { status: 429 }
    );
  }
  const body = await request.json().catch(() => ({})) as Record<string, string>;
  const phone = body.phone ? normalizePhoneMX(body.phone) : undefined;
  const { name, address, age, sex, city, branch_id, email, consultation_reason } = body;
  // Campos obligatorios simplificados: solo telefono, nombre y sucursal.
  // (Direccion, edad, sexo, ciudad y correo ya no se piden, quedan opcionales.)
  if (!phone || !name || !branch_id) {
    return NextResponse.json(
      { error: "MISSING_FIELDS", message: "Completa todos los campos obligatorios" },
      { status: 400 }
    );
  }
  const admin = createAdminClient();
  // Buscar cualquier perfil con este telefono, incluyendo los dados de baja
  // (soft-delete). No basta con ignorar los dados de baja: su cuenta de
  // acceso (auth.users, con el email derivado del telefono) sigue existiendo
  // y no se puede borrar mientras el perfil exista -- por regla nunca se
  // borra de verdad a un paciente -- asi que si alguien vuelve a registrar
  // ese mismo telefono hay que REACTIVAR ese perfil viejo en vez de intentar
  // crear uno nuevo (lo cual fallaria por el correo ya usado).
  const { data: existing } = await admin
    .from("profiles")
    .select("id, deleted_at")
    .eq("phone", phone)
    .maybeSingle();

  if (existing && !existing.deleted_at) {
    return NextResponse.json(
      { error: "ALREADY_REGISTERED", message: "Este numero ya esta registrado" },
      { status: 409 }
    );
  }

  let patientId: string;

  if (existing && existing.deleted_at) {
    // Reactivar: el usuario de acceso (auth.users) ya existe con la misma
    // formula de email/password derivada del telefono, no hace falta
    // tocarlo. Solo se reactiva el perfil con los datos nuevos.
    patientId = existing.id;
    const { error: reactivateError } = await admin
      .from("profiles")
      .update({
        deleted_at: null,
        name: name.trim(),
        address: address?.trim() || null,
        age: age ? parseInt(age, 10) : null,
        sex: sex || null,
        city: city?.trim() || null,
        branch_id,
        email: email?.trim() || null,
        consultation_reason: consultation_reason?.trim() || null,
        roles: ["PACIENTE"],
      })
      .eq("id", patientId);
    if (reactivateError) {
      return NextResponse.json(
        { error: "PROFILE_ERROR", message: "Error al reactivar el perfil" },
        { status: 500 }
      );
    }
  } else {
    // Crear usuario en auth.users
    const { data: authUser, error: createError } = await admin.auth.admin.createUser({
      email: phoneToEmail(phone),
      password: derivePatientPassword(phone),
      email_confirm: true,
    });
    if (createError || !authUser.user) {
      return NextResponse.json(
        { error: "AUTH_ERROR", message: "Error al crear la cuenta" },
        { status: 500 }
      );
    }
    patientId = authUser.user.id;
    // Insertar perfil
    const { error: profileError } = await admin.from("profiles").insert({
      id: patientId,
      phone,
      name: name.trim(),
      address: address?.trim() || null,
      age: age ? parseInt(age, 10) : null,
      sex: sex || null,
      city: city?.trim() || null,
      branch_id,
      email: email?.trim() || null,
      consultation_reason: consultation_reason?.trim() || null,
      roles: ["PACIENTE"],
    });
    if (profileError) {
      // Rollback: eliminar el usuario de auth si el perfil fallo
      await admin.auth.admin.deleteUser(patientId);
      return NextResponse.json(
        { error: "PROFILE_ERROR", message: "Error al guardar el perfil" },
        { status: 500 }
      );
    }
  }
  // Auto-login tras registro
  const { supabase, applyTo } = createRouteClient(request);
  await supabase.auth.signInWithPassword({
    email: phoneToEmail(phone),
    password: derivePatientPassword(phone),
  });
  const response = NextResponse.json(
    { nextPath: getRolePath("PACIENTE") },
    { status: 201 }
  );
  applyTo(response);
  return response;
}
