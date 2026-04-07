import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { clinicaId } = await req.json();

    if (!clinicaId) {
      return Response.json({ error: 'clinicaId é obrigatório' }, { status: 400 });
    }

    // Busca todos os convênios ativos da clínica
    const convenios = await base44.asServiceRole.entities.ConvenioClinicas.filter({
      status: 'ativo'
    });

    // Identifica APENAS clínicas com convênio direto ativo
    const clinicasPermitidas = new Set([clinicaId]);
    convenios.forEach(convenio => {
      if (convenio.compartilha_pacientes) {
        if (convenio.clinica_origem_id === clinicaId) {
          clinicasPermitidas.add(convenio.clinica_destino_id);
        } else if (convenio.clinica_destino_id === clinicaId) {
          clinicasPermitidas.add(convenio.clinica_origem_id);
        }
      }
    });

    // Busca pacientes próprios da clínica
    const pacientesProprios = await base44.asServiceRole.entities.Patient.filter({
      clinic_id: clinicaId
    });

    // Busca pacientes compartilhados apenas de clínicas diretamente permitidas
    const pacientesCompartilhados = [];
    for (const clinicaPermitida of clinicasPermitidas) {
      if (clinicaPermitida === clinicaId) continue;
      const pacientesClinica = await base44.asServiceRole.entities.Patient.filter({
        clinic_id: clinicaPermitida
      });
      pacientesCompartilhados.push(
        ...pacientesClinica.map(p => ({
          ...p,
          clinica_origem: clinicaPermitida,
          acesso_compartilhado: true,
          pode_criar_prontuario: true
        }))
      );
    }

    return Response.json({
      clinicaId,
      clinicasPermitidas: Array.from(clinicasPermitidas),
      pacientesProprios: pacientesProprios.map(p => ({ ...p, proprio: true })),
      pacientesCompartilhados,
      totalPacientes: pacientesProprios.length + pacientesCompartilhados.length,
      totalPacientesProprios: pacientesProprios.length,
      totalPacientesCompartilhados: pacientesCompartilhados.length
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});