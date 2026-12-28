import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { BotsManager } from "./BotsManager";

export default async function ClienteWhatsappApiPage({
  params,
}: {
  params: Promise<{ clienteId: string }>;
}) {
  const { clienteId } = await params;

  const admin = createAdminClient();
  const { data: cliente } = await admin
    .from("whatsapp_api_clientes")
    .select("nombre")
    .eq("id", clienteId)
    .maybeSingle();

  if (!cliente) notFound();

  return <BotsManager clienteId={clienteId} clienteNombre={cliente.nombre} />;
}
