import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Search, Building2, Link2, Loader2 } from "lucide-react";
import { ConvenioEmpresa } from "@/entities/ConvenioEmpresa";
import { ConvenioServico } from "@/entities/ConvenioServico";

type ConvenioEmpresaRow = {
  id?: string;
  nome_convenio?: string;
  nome_empresa?: string;
  cnpj_empresa?: string;
  contato_empresa?: string;
  descricao?: string;
  regras?: unknown;
  tipo_desconto?: string;
  valor_desconto?: number;
};

type ConvenioServicoRow = { id?: string; convenio_id?: string };

export default function ClinicConvenios() {
  const [convenios, setConvenios] = useState<ConvenioEmpresaRow[]>([]);
  const [convenioServicos, setConvenioServicos] = useState<ConvenioServicoRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [clinicId, setClinicId] = useState<string | null>(null);

  // Modal vincular
  const [showVincularModal, setShowVincularModal] = useState(false);
  const [cnpjBusca, setCnpjBusca] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [convenioEncontrado, setConvenioEncontrado] = useState<ConvenioEmpresaRow | null>(null);
  const [vinculando, setVinculando] = useState(false);
  const [buscaRealizada, setBuscaRealizada] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const sessionUser = sessionStorage.getItem('clinic_user');
      if (sessionUser) {
        const { clinic_id } = JSON.parse(sessionUser);
        setClinicId(clinic_id);
        const [list, cs] = await Promise.all([
          ConvenioEmpresa.filter({ clinica_id: clinic_id }),
          ConvenioServico.filter({ clinica_id: clinic_id }),
        ]);
        const filtered = list.filter(c => c.nome_convenio?.toLowerCase() !== "particular");
        setConvenios(filtered);
        setConvenioServicos(cs);
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar convênios:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleBuscarCNPJ = async () => {
    if (!cnpjBusca.trim()) return;
    setBuscando(true);
    setBuscaRealizada(false);
    setConvenioEncontrado(null);
    try {
      const cnpjLimpo = cnpjBusca.replace(/\D/g, '');
      const todos = await ConvenioEmpresa.list();
      const encontrado = todos.find(c => {
        const cnpjReg = (c.cnpj_empresa || '').replace(/\D/g, '');
        return cnpjReg === cnpjLimpo;
      });
      setConvenioEncontrado(encontrado || null);
      setBuscaRealizada(true);
    } catch (error: unknown) {
      console.error("Erro ao buscar convênio:", error);
    } finally {
      setBuscando(false);
    }
  };

  const handleVincular = async () => {
    if (!convenioEncontrado || !clinicId) return;
    const jaVinculado = convenios.some(c => (c.cnpj_empresa || '').replace(/\D/g, '') === (convenioEncontrado.cnpj_empresa || '').replace(/\D/g, ''));
    if (jaVinculado) { alert("Este convênio já está vinculado à sua clínica."); return; }
    setVinculando(true);
    try {
      await ConvenioEmpresa.create({
        clinica_id: clinicId,
        nome_convenio: convenioEncontrado.nome_convenio,
        nome_empresa: convenioEncontrado.nome_empresa,
        cnpj_empresa: convenioEncontrado.cnpj_empresa,
        contato_empresa: convenioEncontrado.contato_empresa,
        descricao: convenioEncontrado.descricao,
        regras: convenioEncontrado.regras,
        tipo_desconto: convenioEncontrado.tipo_desconto,
        valor_desconto: convenioEncontrado.valor_desconto,
        ativo: true,
        status: 'aprovado',
        data_solicitacao: new Date().toISOString().split('T')[0],
      });
      setShowVincularModal(false);
      setCnpjBusca("");
      setConvenioEncontrado(null);
      setBuscaRealizada(false);
      loadData();
    } catch (error: unknown) {
      console.error("Erro ao vincular convênio:", error);
      const msg = error instanceof Error ? error.message : String(error);
      alert("Erro ao vincular convênio: " + msg);
    } finally {
      setVinculando(false);
    }
  };

  const formatCNPJ = (v: string) => {
    const digits = v.replace(/\D/g, '').slice(0, 14);
    return digits
      .replace(/(\d{2})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1/$2')
      .replace(/(\d{4})(\d)/, '$1-$2');
  };

  const filteredConvenios = convenios.filter(c =>
    c.nome_convenio?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.nome_empresa?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#007066]"></div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Convênios</h1>
          <p className="text-slate-600 mt-1">Convênios vinculados à sua clínica</p>
        </div>
        <Button
          onClick={() => { setShowVincularModal(true); setCnpjBusca(""); setConvenioEncontrado(null); setBuscaRealizada(false); }}
          className="bg-gradient-to-r from-[#007066] to-[#005a52]"
        >
          <Link2 className="w-4 h-4 mr-2" />
          Vincular Convênio à Clínica
        </Button>
      </div>

      <div className="relative mb-6">
        <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
        <Input
          placeholder="Buscar por nome do convênio ou empresa..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      <div className="grid gap-4">
        {filteredConvenios.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Building2 className="w-12 h-12 text-slate-400 mb-4" />
              <p className="text-slate-600 text-center">
                {searchTerm ? "Nenhum convênio encontrado" : "Sua clínica não possui convênios vinculados"}
              </p>
              {!searchTerm && (
                <Button
                  className="mt-4 bg-[#007066] hover:bg-[#005a52]"
                  onClick={() => { setShowVincularModal(true); setCnpjBusca(""); setConvenioEncontrado(null); setBuscaRealizada(false); }}
                >
                  <Link2 className="w-4 h-4 mr-2" />
                  Vincular Convênio
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          filteredConvenios.map(conv => {
            const qtdServicos = convenioServicos.filter(cs => cs.convenio_id === conv.id).length;
            return (
              <Card key={conv.id} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-xl font-semibold text-slate-900">{conv.nome_convenio}</h3>
                        <Badge className="bg-green-100 text-green-800">Ativo</Badge>
                        {qtdServicos > 0 && (
                          <Badge className="bg-blue-100 text-blue-800">{qtdServicos} Procedimento{qtdServicos > 1 ? 's' : ''}</Badge>
                        )}
                      </div>
                      <div className="space-y-1 text-sm text-slate-600">
                        <p><span className="font-medium">Empresa:</span> {conv.nome_empresa}</p>
                        {conv.cnpj_empresa && <p><span className="font-medium">CNPJ:</span> {conv.cnpj_empresa}</p>}
                        {conv.contato_empresa && <p><span className="font-medium">Contato:</span> {conv.contato_empresa}</p>}
                        {conv.descricao && <p><span className="font-medium">Descrição:</span> {conv.descricao}</p>}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Modal Vincular Convênio */}
      <Dialog open={showVincularModal} onOpenChange={setShowVincularModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Link2 className="w-5 h-5 text-[#007066]" />
              Vincular Convênio à Clínica
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>CNPJ da Empresa Conveniada</Label>
              <div className="flex gap-2 mt-1">
                <Input
                  placeholder="00.000.000/0000-00"
                  value={cnpjBusca}
                  onChange={e => { setCnpjBusca(formatCNPJ(e.target.value)); setConvenioEncontrado(null); setBuscaRealizada(false); }}
                  onKeyDown={e => e.key === 'Enter' && handleBuscarCNPJ()}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleBuscarCNPJ}
                  disabled={buscando || cnpjBusca.replace(/\D/g, '').length < 14}
                >
                  {buscando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            {buscaRealizada && !convenioEncontrado && (
              <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
                Nenhum convênio encontrado com este CNPJ.
              </div>
            )}

            {convenioEncontrado && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 space-y-2">
                <p className="text-sm font-semibold text-emerald-700">Convênio encontrado:</p>
                <p className="font-bold text-slate-800">{convenioEncontrado.nome_convenio}</p>
                <p className="text-sm text-slate-600"><span className="font-medium">Empresa:</span> {convenioEncontrado.nome_empresa}</p>
                {convenioEncontrado.cnpj_empresa && (
                  <p className="text-sm text-slate-600"><span className="font-medium">CNPJ:</span> {convenioEncontrado.cnpj_empresa}</p>
                )}
                {convenioEncontrado.descricao && (
                  <p className="text-sm text-slate-600"><span className="font-medium">Descrição:</span> {convenioEncontrado.descricao}</p>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setShowVincularModal(false)}>Cancelar</Button>
              {convenioEncontrado && (
                <Button
                  onClick={handleVincular}
                  disabled={vinculando}
                  className="bg-[#007066] hover:bg-[#005a52]"
                >
                  {vinculando ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Link2 className="w-4 h-4 mr-2" />}
                  Confirmar Vínculo
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}