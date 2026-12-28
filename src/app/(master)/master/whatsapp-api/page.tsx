import { ClientesManager } from "./ClientesManager";

// Entrada al "Asistente WhatsApp" por API -- distinto del chat simulado
// de /master/asistente-whatsapp (renombrado en el menu a "Asistente
// Chat DrNatury"). Aqui primero se elige/da de alta el CLIENTE
// (negocio), y entrando a uno se ve la lista de sus bots por servicio.
export default function WhatsappApiPage() {
  return <ClientesManager />;
}
