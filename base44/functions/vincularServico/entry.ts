import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { idServicoOrigem, idServicoDestino } = await req.json();

    if (!idServicoOrigem || !idServicoDestino) {
      return Response.json({ error: 'idServicoOrigem e idServicoDestino são obrigatórios' }, { status: 400 });
    }

    if (idServicoOrigem === idServicoDestino) {
      return Response.json({ error: 'Os serviços devem ser diferentes' }, { status: 400 });
    }

    // Busca os dois serviços
    const [origensArr, destinosArr] = await Promise.all([
      base44.asServiceRole.entities.Service.filter({ id: idServicoOrigem }),
      base44.asServiceRole.entities.Service.filter({ id: idServicoDestino }),
    ]);

    const origem = origensArr[0];
    const destino = destinosArr[0];

    if (!origem) return Response.json({ error: 'Serviço de origem não encontrado' }, { status: 404 });
    if (!destino) return Response.json({ error: 'Serviço de destino não encontrado' }, { status: 404 });

    // Verifica se pertencem à mesma clínica
    if (origem.clinic_id !== destino.clinic_id) {
      return Response.json({ error: 'Os serviços devem pertencer à mesma clínica' }, { status: 400 });
    }

    // Verifica que origem é Particular
    if (!origem.is_particular) {
      return Response.json({ error: 'O serviço de origem deve ser do tipo Particular' }, { status: 400 });
    }

    // Verifica que destino é MED Corporate (tem ConvenioServico com convenio_id === "med_corporate")
    const convenioServicoDestino = await base44.asServiceRole.entities.ConvenioServico.filter({
      service_id: idServicoDestino,
      convenio_id: 'med_corporate',
    });
    if (convenioServicoDestino.length === 0) {
      return Response.json({ error: 'O serviço de destino deve ser do tipo MED Corporate' }, { status: 400 });
    }

    // Verifica se já existe vínculo para o serviço Particular
    const existente = await base44.asServiceRole.entities.ServicoVinculado.filter({
      id_origem: idServicoOrigem,
    });
    if (existente.length > 0) {
      return Response.json({ error: 'Este serviço Particular já possui um vínculo com MED Corporate' }, { status: 409 });
    }

    // Cria o vínculo
    const vinculo = await base44.asServiceRole.entities.ServicoVinculado.create({
      clinic_id: origem.clinic_id,
      id_origem: idServicoOrigem,
      id_destino: idServicoDestino,
    });

    return Response.json({ success: true, vinculo });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});