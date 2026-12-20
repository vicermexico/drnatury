-- Nuevo template de WhatsApp para cuando se reagenda una cita.
-- Antes, al reagendar una cita solo se mandaba una notificación push
-- (reutilizando el texto de "appointment_booked"); ahora se manda un
-- mensaje real de WhatsApp al paciente con la fecha/hora nueva, usando
-- este template (CLAUDE.md regla 7: templates nunca hardcoded).
insert into whatsapp_templates (key, body, description)
values (
  'appointment_rescheduled',
  'Hola {{patient_name}}, tu cita en DrNatury fue reagendada para el {{date}} a las {{time}} en {{branch_name}}.',
  'Mensaje de WhatsApp al paciente cuando su cita es reagendada (nueva fecha/hora)'
)
on conflict (key) do nothing;
