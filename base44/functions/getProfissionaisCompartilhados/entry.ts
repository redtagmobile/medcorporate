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
    // A clínica só vê: ela própria + clínicas com as quais possui convênio direto ativo
    const clinicasPermitidas = new Set([clinicaId]); // Sempre inclui a própria clínica
    
    convenios.forEach(convenio => {
      // Bilateral: se clinicaId é origem ou destino E compartilhamento está ativado
      if (convenio.compartilha_profissionais) {
        if (convenio.clinica_origem_id === clinicaId) {
          clinicasPermitidas.add(convenio.clinica_destino_id);
        } else if (convenio.clinica_destino_id === clinicaId) {
          clinicasPermitidas.add(convenio.clinica_origem_id);
        }
      }
    });

    // Busca profissionais próprios
    const profissionaisProprios = await base44.asServiceRole.entities.Professional.filter({
      clinica_origem_id: clinicaId
    });

    // Busca profissionais compartilhados apenas de clínicas diretamente permitidas
    const profissionaisCompartilhados = [];
    for (const clinicaPermitida of clinicasPermitidas) {
      // Pula a própria clínica (já foi adicionada acima)
      if (clinicaPermitida === clinicaId) continue;
      const profissionaisClinica = await base44.asServiceRole.entities.Professional.filter({
        clinica_origem_id: clinicaPermitida
      });
      profissionaisCompartilhados.push(
        ...profissionaisClinica.map(p => ({
          ...p,
          compartilhado_de: clinicaPermitida,
          pode_vincular: true
        }))
      );
    }

    return Response.json({
      clinicaId,
      clinicasPermitidas: Array.from(clinicasPermitidas),
      profissionaisProprios: profissionaisProprios.map(p => ({ ...p, proprio: true })),
      profissionaisCompartilhados,
      totalProfissionais: profissionaisProprios.length + profissionaisCompartilhados.length,
      totalProfissionaisProprios: profissionaisProprios.length,
      totalProfissionaisCompartilhados: profissionaisCompartilhados.length
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});