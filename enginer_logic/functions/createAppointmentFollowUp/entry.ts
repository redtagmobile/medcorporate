import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const now = new Date();

    // Busca agendamentos que chegaram à sua hora (agendado ou confirmado)
    const Appointment = await base44.asServiceRole.entities.Appointment.list();
    
    for (const apt of Appointment) {
      if (apt.status !== "agendado" && apt.status !== "confirmado") continue;

      // Verifica se agora é a hora do agendamento ou já passou
      const [hours, minutes] = apt.appointment_time.split(':').map(Number);
      const aptDateTime = new Date(apt.appointment_date + 'T00:00:00');
      aptDateTime.setHours(hours, minutes, 0, 0);

      // Se já passou a hora do agendamento, cria acompanhamento
      if (now >= aptDateTime) {
        try {
          // Verifica se já existe acompanhamento para este agendamento
          const existingFollowUp = await base44.asServiceRole.entities.Acompanhamento.filter({
            patient_id: apt.patient_id,
            professional_id: apt.professional_id,
            clinic_id: apt.clinic_id,
            status: "aguardando"
          });

          // Se não existe, cria novo
          if (!existingFollowUp.length) {
            await base44.asServiceRole.entities.Acompanhamento.create({
              clinic_id: apt.clinic_id,
              patient_id: apt.patient_id,
              professional_id: apt.professional_id,
              status: "aguardando",
              data_criacao: now.toISOString(),
              historico: []
            });
          }
        } catch (err) {
          console.error(`Erro ao criar acompanhamento para agendamento ${apt.id}:`, err);
        }
      }
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error("Erro em createAppointmentFollowUp:", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});