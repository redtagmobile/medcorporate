import React, { useState, useEffect } from "react";
import { AccessLog } from "@/entities/AccessLog";
import { Clinic } from "@/entities/Clinic";
import { Professional } from "@/entities/Professional";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, History, User, Building2, ShieldCheck, ShieldX } from "lucide-react";
import TablePagination from "../components/ui/TablePagination";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type ClinicRow = { id: string; name?: string };
type ProfessionalRow = { id: string; full_name?: string; categorias?: string[] };
type AccessLogRow = {
  id: string;
  timestamp?: string;
  clinica_id?: string;
  clinica_origem?: string;
  recurso_id?: string;
  usuario_id?: string;
  tipo_recurso?: string;
  acao?: string;
  status?: string;
  conveniado?: boolean;
};

export default function AdminHistorico() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [hasMore, setHasMore] = useState(false);
  const [logs, setLogs] = useState<AccessLogRow[]>([]);
  const [clinics, setClinics] = useState<ClinicRow[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [clinicFilter, setClinicFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [acaoFilter, setAcaoFilter] = useState("all");

  const handleFilterChange =
    (setter: React.Dispatch<React.SetStateAction<string>>) => (val: string) => {
      setter(val);
      setCurrentPage(1);
    };
  const [categoryFilter, setCategoryFilter] = useState("all");

  useEffect(() => { loadDropdowns(); }, []);

  useEffect(() => {
    if (!loading) fetchLogs();
  }, [currentPage, pageSize, clinicFilter, statusFilter, acaoFilter, loading]);

  const loadDropdowns = async () => {
    try {
      const [clinicsData, professionalsData] = await Promise.all([
        Clinic.list("-created_date", 500),
        Professional.list("-created_date", 500),
      ]);
      setClinics(clinicsData as ClinicRow[]);
      setProfessionals(professionalsData as ProfessionalRow[]);
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLogs = async () => {
    try {
      const query: Record<string, string> = {};
      if (clinicFilter !== "all") query.clinica_id = clinicFilter;
      if (statusFilter !== "all") query.status = statusFilter;
      if (acaoFilter !== "all") query.acao = acaoFilter;
      const skip = (currentPage - 1) * pageSize;
      const data = (await AccessLog.filter(query, "-timestamp", pageSize + 1, skip)) as AccessLogRow[];
      const more = data.length > pageSize;
      setLogs(
        data.slice(0, pageSize).filter(
          (log) => log.tipo_recurso === "clinica" || log.tipo_recurso === "profissional"
        )
      );
      setHasMore(more);
    } catch (error) {
      console.error("Erro ao carregar histórico:", error);
    }
  };

  const getClinicName = (id: string | undefined) => clinics.find((c) => c.id === id)?.name || id || "—";

  const getProfessionalName = (id: string | undefined) =>
    professionals.find((p) => p.id === id)?.full_name || id || "—";

  const getUniqueProfessionalCategories = (): string[] => {
    const categories = new Set<string>();
    professionals.forEach((p) => {
      if (p.categorias && Array.isArray(p.categorias)) {
        p.categorias.forEach((cat) => categories.add(String(cat)));
      }
    });
    return Array.from(categories).sort();
  };

  const categoryLabel: Record<string, string> = {
    ginecologia: "Ginecologia",
    clinica_medica: "Clínica Médica",
    ultrassonografia: "Ultrassonografia",
    ortopedia: "Ortopedia",
    endocrinologia: "Endocrinologia",
    neurologia: "Neurologia",
    cardiologia: "Cardiologia",
    pediatria: "Pediatria",
    psicologia: "Psicologia",
    fisioterapia: "Fisioterapia",
    dermatologia: "Dermatologia",
    odontologia: "Odontologia",
  };

  const acaoLabel: Record<string, string> = {
    visualizar: "Visualizar",
    criar: "Criar",
    editar: "Editar",
    deletar: "Deletar",
    login: "Login",
  };

  const statusConfig: Record<string, { label: string; class: string }> = {
    sucesso: { label: "Sucesso", class: "bg-green-100 text-green-800" },
    negado: { label: "Negado", class: "bg-red-100 text-red-800" },
    erro: { label: "Erro", class: "bg-yellow-100 text-yellow-800" },
  };

  const filtered = logs.filter(log => {
    const clinicName = getClinicName(log.clinica_id).toLowerCase();
    const professionalName = log.tipo_recurso === "profissional" ? getProfessionalName(log.recurso_id).toLowerCase() : "";
    const origemName = log.clinica_origem ? getClinicName(log.clinica_origem).toLowerCase() : "";
    const professional = log.tipo_recurso === "profissional" ? professionals.find(p => p.id === log.recurso_id) : null;
    const matchSearch = !searchTerm ||
      clinicName.includes(searchTerm.toLowerCase()) ||
      professionalName.includes(searchTerm.toLowerCase()) ||
      origemName.includes(searchTerm.toLowerCase()) ||
      (log.usuario_id || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchCategory = categoryFilter === "all" || log.tipo_recurso === "clinica" || (professional?.categorias && professional.categorias.includes(categoryFilter));
    return matchSearch && matchCategory;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#007066]"></div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
          <History className="w-8 h-8 text-[#007066]" />
          Histórico de Acesso
        </h1>
        <p className="text-slate-500 mt-1">Registro de todas as ações realizadas no sistema</p>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="bg-green-50 border-green-200">
          <CardContent className="p-4 flex items-center gap-3">
            <ShieldCheck className="w-8 h-8 text-green-600" />
            <div>
              <p className="text-xs text-green-700 font-medium">Acessos com Sucesso</p>
              <p className="text-2xl font-bold text-green-900">{logs.filter(l => l.status === "sucesso").length}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-red-50 border-red-200">
          <CardContent className="p-4 flex items-center gap-3">
            <ShieldX className="w-8 h-8 text-red-600" />
            <div>
              <p className="text-xs text-red-700 font-medium">Acessos Negados</p>
              <p className="text-2xl font-bold text-red-900">{logs.filter(l => l.status === "negado").length}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-4 flex items-center gap-3">
            <History className="w-8 h-8 text-blue-600" />
            <div>
              <p className="text-xs text-blue-700 font-medium">Total de Registros</p>
              <p className="text-2xl font-bold text-blue-900">{logs.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card className="mb-6">
        <CardContent className="p-4 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Buscar por clínica, usuário..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={clinicFilter} onValueChange={handleFilterChange(setClinicFilter)}>
            <SelectTrigger className="w-52">
              <SelectValue placeholder="Todas as clínicas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as clínicas</SelectItem>
              {clinics.map(c => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={handleFilterChange(setStatusFilter)}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="sucesso">Sucesso</SelectItem>
              <SelectItem value="negado">Negado</SelectItem>
              <SelectItem value="erro">Erro</SelectItem>
            </SelectContent>
          </Select>
          <Select value={acaoFilter} onValueChange={handleFilterChange(setAcaoFilter)}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Ação" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as ações</SelectItem>
              <SelectItem value="login">Login</SelectItem>
              <SelectItem value="visualizar">Visualizar</SelectItem>
              <SelectItem value="criar">Criar</SelectItem>
              <SelectItem value="editar">Editar</SelectItem>
              <SelectItem value="deletar">Deletar</SelectItem>
            </SelectContent>
          </Select>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as categorias</SelectItem>
              {getUniqueProfessionalCategories().map(cat => (
                <SelectItem key={cat} value={cat}>{categoryLabel[cat] || cat}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Tabela */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {filtered.length} registro(s) encontrado(s)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data/Hora</TableHead>
                <TableHead>Clínica</TableHead>
                <TableHead>Usuário</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Ação</TableHead>
                <TableHead>Via Convênio</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-slate-400">
                    Nenhum registro encontrado
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map(log => (
                  <TableRow key={log.id}>
                    <TableCell className="text-sm whitespace-nowrap">
                      {log.timestamp
                        ? format(new Date(log.timestamp), "dd/MM/yyyy HH:mm", { locale: ptBR })
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        {getClinicName(log.clinica_id)}
                      </div>
                      {log.clinica_origem && log.clinica_origem !== log.clinica_id && (
                        <div className="text-xs text-slate-400 mt-0.5">
                          Origem: {getClinicName(log.clinica_origem)}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span className="truncate max-w-[140px]">
                          {log.tipo_recurso === "profissional" ? getProfessionalName(log.recurso_id) : (log.usuario_id || "—")}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {log.tipo_recurso === "clinica"
                          ? "Clínica"
                          : (() => {
                              const prof = professionals.find((p) => p.id === log.recurso_id);
                              const first = prof?.categorias?.[0];
                              return first ? categoryLabel[first] || first : "—";
                            })()}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm capitalize">
                      {(log.acao && acaoLabel[log.acao]) || log.acao}
                    </TableCell>
                    <TableCell className="text-center">
                      {log.conveniado ? (
                        <Badge className="bg-purple-100 text-purple-800 text-xs">Sim</Badge>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={
                          (log.status && statusConfig[log.status]?.class) || "bg-gray-100 text-gray-700"
                        }
                      >
                        {(log.status && statusConfig[log.status]?.label) || log.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <TablePagination hasMore={hasMore} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />
        </CardContent>
      </Card>
    </div>
  );
}