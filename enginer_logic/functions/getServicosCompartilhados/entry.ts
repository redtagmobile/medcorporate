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

    // Identifica APENAS clínicas com convênio direto ativo (sem herança ou cascata)
    const clinicasPermitidas = new Set([clinicaId]); // Sempre inclui a própria clínica
    
    convenios.forEach(convenio => {
      if (convenio.compartilha_servicos) {
        if (convenio.clinica_origem_id === clinicaId) {
          clinicasPermitidas.add(convenio.clinica_destino_id);
        } else if (convenio.clinica_destino_id === clinicaId) {
          clinicasPermitidas.add(convenio.clinica_origem_id);
        }
      }
    });

    // Busca serviços próprios da clínica
    const servicosProprios = await base44.asServiceRole.entities.Service.filter({
      clinic_id: clinicaId
    });

    // Busca serviços compartilhados apenas de clínicas diretamente permitidas
    const servicosCompartilhados = [];
    for (const clinicaPermitida of clinicasPermitidas) {
      if (clinicaPermitida === clinicaId) continue;
      const servicosClinica = await base44.asServiceRole.entities.Service.filter({
        clinic_id: clinicaPermitida
      });
      servicosCompartilhados.push(
        ...servicosClinica.map(s => ({
          ...s,
          compartilhado_de: clinicaPermitida,
          pode_vincular: true
        }))
      );
    }

    return Response.json({
      clinicaId,
      clinicasPermitidas: Array.from(clinicasPermitidas),
      servicosProprios: servicosProprios.map(s => ({ ...s, proprio: true })),
      servicosCompartilhados,
      totalServicos: servicosProprios.length + servicosCompartilhados.length,
      totalServicosProprios: servicosProprios.length,
      totalServicosCompartilhados: servicosCompartilhados.length
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});