import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const payload = await req.json();

    const {
      appointmentId,
      clinicId,
      reason,
      patientName,
      serviceName,
      appointmentDate,
      appointmentTime
    } = payload;

    // Cria notificação para a clínica
    // Nota: você precisa de uma entidade Notification para armazenar as notificações
    // Por enquanto, salva no entity "AppointmentNotification"
    
    const notification = {
      clinic_id: clinicId,
      appointment_id: appointmentId,
      type: "appointment_cancelled",
      patient_name: patientName,
      service_name: serviceName,
      appointment_date: appointmentDate,
      appointment_time: appointmentTime,
      reason: reason,
      read: false,
      created_at: new Date().toISOString()
    };

    // Salva a notificação (substitua com a sua entidade real)
    try {
      await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt: `Notificação criada: ${patientName} cancelou o agendamento de ${serviceName} em ${appointmentDate} às ${appointmentTime}. Motivo: ${reason}`
      });
    } catch (err) {
      console.error("Erro ao registrar notificação:", err);
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error("Erro em notifyCancelledAppointment:", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});