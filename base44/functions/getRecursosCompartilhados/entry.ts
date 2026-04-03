import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { clinicaId, tipo } = await req.json();

    if (!clinicaId || !tipo) {
      return Response.json({ error: 'clinicaId e tipo são obrigatórios' }, { status: 400 });
    }

    // Busca todos os convênios ativos onde a clínica é origem ou destino
    const convenios = await base44.asServiceRole.entities.ConvenioClinicas.filter({
      status: 'ativo'
    });

    const clinicasConectadas = [];
    const compartilhamentoPermitido = {};

    convenios.forEach(convenio => {
      if (convenio.clinica_origem_id === clinicaId) {
        clinicasConectadas.push(convenio.clinica_destino_id);
        compartilhamentoPermitido[convenio.clinica_destino_id] = {
          profissionais: convenio.compartilha_profissionais,
          servicos: convenio.compartilha_servicos,
          pacientes: convenio.compartilha_pacientes,
          prontuarios: convenio.compartilha_prontuarios
        };
      } else if (convenio.clinica_destino_id === clinicaId) {
        clinicasConectadas.push(convenio.clinica_origem_id);
        compartilhamentoPermitido[convenio.clinica_origem_id] = {
          profissionais: convenio.compartilha_profissionais,
          servicos: convenio.compartilha_servicos,
          pacientes: convenio.compartilha_pacientes,
          prontuarios: convenio.compartilha_prontuarios
        };
      }
    });

    // Remove duplicatas
    const clinicasUnicas = [...new Set(clinicasConectadas)];

    let recursos = [];

    if (tipo === 'profissionais') {
      // Busca profissionais de todas as clínicas conectadas que permitem compartilhamento
      for (const clinicaId of clinicasUnicas) {
        if (compartilhamentoPermitido[clinicaId]?.profissionais) {
          const profissionais = await base44.asServiceRole.entities.Professional.filter({
            clinic_ids: { $elemMatch: { $eq: clinicaId } }
          });
          recursos.push(...profissionais.map(p => ({ ...p, clinica_origem: clinicaId })));
        }
      }
    } else if (tipo === 'servicos') {
      // Busca serviços de todas as clínicas conectadas que permitem compartilhamento
      for (const clinicaId of clinicasUnicas) {
        if (compartilhamentoPermitido[clinicaId]?.servicos) {
          const servicos = await base44.asServiceRole.entities.Service.filter({
            clinic_id: clinicaId
          });
          recursos.push(...servicos.map(s => ({ ...s, clinica_origem: clinicaId })));
        }
      }
    } else if (tipo === 'pacientes') {
      // Busca pacientes de todas as clínicas conectadas que permitem compartilhamento
      for (const clinicaId of clinicasUnicas) {
        if (compartilhamentoPermitido[clinicaId]?.pacientes) {
          const pacientes = await base44.asServiceRole.entities.Patient.filter({
            clinic_id: clinicaId
          });
          recursos.push(...pacientes.map(p => ({ ...p, clinica_origem: clinicaId })));
        }
      }
    } else if (tipo === 'prontuarios') {
      // Busca atendimentos (prontuários) de todas as clínicas conectadas que permitem compartilhamento
      for (const clinicaId of clinicasUnicas) {
        if (compartilhamentoPermitido[clinicaId]?.prontuarios) {
          const atendimentos = await base44.asServiceRole.entities.Atendimento.filter({
            clinic_id: clinicaId
          });
          recursos.push(...atendimentos.map(a => ({ ...a, clinica_origem: clinicaId })));
        }
      }
    }

    return Response.json({
      clinicaId,
      clinicasConectadas: clinicasUnicas,
      compartilhamentoPermitido,
      recursos,
      total: recursos.length
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});