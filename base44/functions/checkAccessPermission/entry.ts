import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const {
      clinicaId,
      usuarioId,
      tipoRecurso,
      recursoId,
      acao,
      clinicaOrigem
    } = await req.json();

    if (!clinicaId || !tipoRecurso || !recursoId || !acao) {
      return Response.json({
        permitido: false,
        status: 'erro',
        motivo: 'Parâmetros obrigatórios faltando'
      }, { status: 400 });
    }

    const acoesPermitidas = ['visualizar', 'criar', 'editar', 'deletar'];
    if (!acoesPermitidas.includes(acao)) {
      return Response.json({
        permitido: false,
        status: 'erro',
        motivo: 'Ação inválida'
      }, { status: 400 });
    }

    // Se é o próprio recurso da clínica, tem acesso total
    if (clinicaId === clinicaOrigem) {
      await registrarAcesso(base44, {
        clinicaId,
        usuarioId,
        tipoRecurso,
        recursoId,
        acao,
        clinicaOrigem,
        conveniado: false,
        nivelAcesso: 'leitura_escrita',
        status: 'sucesso'
      });

      return Response.json({
        permitido: true,
        status: 'sucesso',
        nivelAcesso: 'leitura_escrita',
        mensagem: 'Acesso concedido ao recurso próprio'
      });
    }

    // Busca convênios ativos entre as clínicas
    const convenios = await base44.asServiceRole.entities.ConvenioClinicas.filter({
      status: 'ativo'
    });

    // Mapeia campo de compartilhamento e nível baseado no tipo de recurso
    const mapeamentoRecurso = {
      'profissional': { campo: 'compartilha_profissionais', nivel: 'nivel_profissionais' },
      'servico': { campo: 'compartilha_servicos', nivel: 'nivel_servicos' },
      'paciente': { campo: 'compartilha_pacientes', nivel: 'nivel_pacientes' },
      'prontuario': { campo: 'compartilha_prontuarios', nivel: 'nivel_prontuarios' }
    };

    const mapeamento = mapeamentoRecurso[tipoRecurso];
    if (!mapeamento) {
      await registrarAcesso(base44, {
        clinicaId,
        usuarioId,
        tipoRecurso,
        recursoId,
        acao,
        clinicaOrigem,
        conveniado: false,
        status: 'negado',
        motivonegacao: 'Tipo de recurso inválido'
      });

      return Response.json({
        permitido: false,
        status: 'negado',
        motivo: 'Tipo de recurso não reconhecido'
      });
    }

    // Encontra APENAS convênio direto (sem cascata ou herança)
    const convenioRelevante = convenios.find(c => {
      // Verifica se clinicaId é parte do convênio com clinicaOrigem (bilateral apenas)
      const temConvenioBilateral = 
        (c.clinica_origem_id === clinicaId && c.clinica_destino_id === clinicaOrigem) ||
        (c.clinica_destino_id === clinicaId && c.clinica_origem_id === clinicaOrigem);
      return temConvenioBilateral;
    });

    if (!convenioRelevante || !convenioRelevante[mapeamento.campo]) {
      await registrarAcesso(base44, {
        clinicaId,
        usuarioId,
        tipoRecurso,
        recursoId,
        acao,
        clinicaOrigem,
        conveniado: false,
        status: 'negado',
        motivonegacao: 'Convênio não ativo ou compartilhamento não permitido'
      });

      return Response.json({
        permitido: false,
        status: 'negado',
        motivo: 'Convênio não ativo ou compartilhamento não permitido para este recurso'
      });
    }

    const nivelAcesso = convenioRelevante[mapeamento.nivel] || 'apenas_leitura';

    // Valida ação contra nível de acesso
    const acaoEscrita = ['criar', 'editar', 'deletar'].includes(acao);
    if (acaoEscrita && nivelAcesso === 'apenas_leitura') {
      await registrarAcesso(base44, {
        clinicaId,
        usuarioId,
        tipoRecurso,
        recursoId,
        acao,
        clinicaOrigem,
        conveniado: true,
        nivelAcesso,
        status: 'negado',
        motivonegacao: 'Permissão de escrita não concedida (apenas leitura permitida)'
      });

      return Response.json({
        permitido: false,
        status: 'negado',
        motivo: 'Apenas visualização permitida para este recurso compartilhado'
      });
    }

    // Acesso concedido
    await registrarAcesso(base44, {
      clinicaId,
      usuarioId,
      tipoRecurso,
      recursoId,
      acao,
      clinicaOrigem,
      conveniado: true,
      nivelAcesso,
      status: 'sucesso'
    });

    return Response.json({
      permitido: true,
      status: 'sucesso',
      nivelAcesso,
      conveniado: true,
      mensagem: `Acesso concedido via convênio (${nivelAcesso})`
    });
  } catch (error) {
    return Response.json({ 
      permitido: false,
      status: 'erro',
      motivo: error.message 
    }, { status: 500 });
  }
});

async function registrarAcesso(base44, dados) {
  const agora = new Date().toISOString();
  
  await base44.asServiceRole.entities.AccessLog.create({
    clinica_id: dados.clinicaId,
    usuario_id: dados.usuarioId || 'sistema',
    tipo_recurso: dados.tipoRecurso,
    recurso_id: dados.recursoId,
    acao: dados.acao,
    clinica_origem: dados.clinicaOrigem,
    conveniado: dados.conveniado,
    nivel_acesso: dados.nivelAcesso || 'apenas_leitura',
    status: dados.status,
    motivo_negacao: dados.motivonegacao || null,
    timestamp: agora,
    detalhes: JSON.stringify({
      acao: dados.acao,
      status: dados.status,
      nivelAcesso: dados.nivelAcesso
    })
  });
}