import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { clinicaId, pacienteId } = await req.json();

    if (!clinicaId || !pacienteId) {
      return Response.json({ 
        error: 'clinicaId e pacienteId são obrigatórios' 
      }, { status: 400 });
    }

    // Verifica se a clínica tem acesso ao paciente
    const paciente = await base44.asServiceRole.entities.Patient.filter({
      id: pacienteId
    });

    if (!paciente || paciente.length === 0) {
      return Response.json({ error: 'Paciente não encontrado' }, { status: 404 });
    }

    const clinicaPaciente = paciente[0].clinic_id;

    // Busca todos os convênios ativos
    const convenios = await base44.asServiceRole.entities.ConvenioClinicas.filter({
      status: 'ativo'
    });

    // Identifica se há permissão de compartilhamento de prontuários (apenas convênio direto)
    let temAcesso = clinicaId === clinicaPaciente; // Próprio prontuário

    // Verifica apenas convênio direto (sem cascata ou herança)
    if (!temAcesso) {
      const temConvenioDireto = convenios.some(convenio => {
        const temConvenioBilateral = 
          (convenio.clinica_origem_id === clinicaId && convenio.clinica_destino_id === clinicaPaciente) ||
          (convenio.clinica_destino_id === clinicaId && convenio.clinica_origem_id === clinicaPaciente);
        return temConvenioBilateral && convenio.compartilha_prontuarios;
      });
      temAcesso = temConvenioDireto;
    }

    if (!temAcesso) {
      return Response.json({ 
        error: 'Acesso negado. Não há convênio com compartilhamento de prontuários.' 
      }, { status: 403 });
    }

    // Busca todos os prontuários do paciente
    const prontuarios = await base44.asServiceRole.entities.Prontuario.filter({
      paciente_id: pacienteId
    });

    // Organiza prontuários por clínica de origem para rastreabilidade
    const prontuariosOrganizados = prontuarios.map(prontuario => ({
      ...prontuario,
      clinica_origem: prontuario.clinica_id,
      pode_visualizar: true,
      pode_criar_novo: clinicaId === clinicaPaciente || 
                       convenios.some(c => 
                         (c.clinica_origem_id === clinicaId && c.clinica_destino_id === clinicaPaciente ||
                          c.clinica_destino_id === clinicaId && c.clinica_origem_id === clinicaPaciente) && 
                         c.compartilha_prontuarios
                       )
    }));

    // Ordena por data de atendimento (mais recente primeiro)
    prontuariosOrganizados.sort((a, b) => 
      new Date(b.data_atendimento) - new Date(a.data_atendimento)
    );

    return Response.json({
      pacienteId,
      clinicaId,
      clinicaPaciente,
      temAcesso,
      totalProntuarios: prontuariosOrganizados.length,
      prontuarios: prontuariosOrganizados,
      pacienteInfo: {
        id: paciente[0].id,
        full_name: paciente[0].full_name,
        cpf: paciente[0].cpf,
        birth_date: paciente[0].birth_date,
        email: paciente[0].email,
        phone: paciente[0].phone
      }
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});