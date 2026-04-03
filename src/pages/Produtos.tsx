import { useState, useEffect } from "react";
import { Produto } from "@/entities/Produto";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  Plus,
  Edit,
  Search,
  AlertTriangle
} from "lucide-react";

import ProdutoForm from "../components/clinic/ProdutoForm";
import TablePagination from "../components/ui/TablePagination";

type ClinicUser = { id?: string; clinic_id?: string };
type ProdutoRow = {
  id: string;
  name: string;
  category: string;
  supplier?: string;
  barcode?: string;
  price?: number;
  cost?: number;
  stock_quantity?: number;
  min_stock?: number;
  status?: string;
};

export default function ProdutosPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [produtos, setProdutos] = useState<ProdutoRow[]>([]);
  const [filteredProdutos, setFilteredProdutos] = useState<ProdutoRow[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [user, setUser] = useState<ClinicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduto, setEditingProduto] = useState<ProdutoRow | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      const filtered = produtos.filter(p => 
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.supplier?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredProdutos(filtered);
    } else {
      setFilteredProdutos(produtos);
    }
  }, [searchTerm, produtos]);

  const loadData = async () => {
    try {
      let sessionUser: ClinicUser | null = null;
      try {
        const raw = sessionStorage.getItem("clinic_user");
        if (raw) sessionUser = JSON.parse(raw) as ClinicUser;
      } catch {
        sessionUser = null;
      }
      setUser(sessionUser);
      
      if (sessionUser?.clinic_id) {
        const produtosData = (await Produto.filter({ clinic_id: sessionUser.clinic_id }, "name")) as ProdutoRow[];
        setProdutos(produtosData);
        setFilteredProdutos(produtosData);
      }
    } catch (error) {
      console.error("Erro ao carregar produtos:", error);
    }
    setLoading(false);
  };

  const handleSaveProduto = async (produtoData: Record<string, unknown>) => {
    try {
      if (!user?.clinic_id) return;
      const dataWithClinic = {
        ...produtoData,
        clinic_id: user.clinic_id,
      };

      if (editingProduto) {
        await Produto.update(editingProduto.id, dataWithClinic);
      } else {
        await Produto.create(dataWithClinic);
      }
      
      setShowForm(false);
      setEditingProduto(null);
      loadData();
    } catch (error: unknown) {
      console.error("Erro ao salvar produto:", error);
      alert("Erro ao salvar produto. Tente novamente.");
    }
  };

  const handleEditProduto = (produto: ProdutoRow) => {
    setEditingProduto(produto);
    setShowForm(true);
  };

  const formatCurrency = (value: number | undefined) => {
    return (value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      medicamento: "Medicamento",
      suplemento: "Suplemento",
      cosmetico: "Cosmético",
      equipamento: "Equipamento",
      material: "Material",
      outros: "Outros"
    };
    return labels[category] || category;
  };

  const getLowStockProducts = () => {
    return produtos.filter((p) => {
      const sq = p.stock_quantity ?? 0;
      const mn = p.min_stock ?? 0;
      return sq <= mn && mn > 0;
    });
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const lowStockProducts = getLowStockProducts();

  const totalSaleValue = produtos.reduce((sum, p) => sum + ((p.price || 0) * (p.stock_quantity || 0)), 0);

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">Produtos</h1>
            <p className="text-slate-600">Gerencie o catálogo de produtos da clínica</p>
          </div>
          <Button onClick={() => { setEditingProduto(null); setShowForm(true); }} className="bg-gradient-to-r from-blue-600 to-blue-700">
            <Plus className="w-5 h-5 mr-2" />
            Novo Produto
          </Button>
        </div>

        {/* Alert de Estoque Baixo */}
        {lowStockProducts.length > 0 && (
          <Card className="mb-6 border-orange-200 bg-orange-50">
            <CardContent className="p-4 flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-orange-600" />
              <div>
                <p className="font-semibold text-orange-900">
                  {lowStockProducts.length} produto(s) com estoque baixo
                </p>
                <p className="text-sm text-orange-700">
                  {lowStockProducts.map(p => p.name).join(", ")}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-blue-700">Total de Produtos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-900">{produtos.length}</div>
              <p className="text-xs text-blue-600 mt-1">Ativos no catálogo</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-green-700">Valor em Estoque</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-900 break-words leading-tight">
                {formatCurrency(produtos.reduce((sum, p) => sum + ((p.cost || 0) * (p.stock_quantity || 0)), 0))}
              </div>
              <p className="text-xs text-green-600 mt-1">Custo total</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-emerald-700">Valor de Venda</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-emerald-900 break-words leading-tight">
                {formatCurrency(totalSaleValue)}
              </div>
              <p className="text-xs text-emerald-600 mt-1">Valor total de saída</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-orange-700">Estoque Baixo</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-900">{lowStockProducts.length}</div>
              <p className="text-xs text-orange-600 mt-1">Produtos abaixo do mínimo</p>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Buscar produtos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle>Lista de Produtos</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produto</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Fornecedor</TableHead>
                  <TableHead className="text-right">Preço Venda</TableHead>
                  <TableHead className="text-center">Estoque</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProdutos.slice((currentPage - 1) * pageSize, currentPage * pageSize).map(produto => (
                  <TableRow key={produto.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{produto.name}</p>
                        {produto.barcode && (
                          <p className="text-xs text-slate-500">{produto.barcode}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {getCategoryLabel(produto.category)}
                      </Badge>
                    </TableCell>
                    <TableCell>{produto.supplier || "-"}</TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(produto.price)}
                    </TableCell>
                    <TableCell className="text-center">
                      <span
                        className={
                          (produto.stock_quantity ?? 0) <= (produto.min_stock ?? 0) &&
                          (produto.min_stock ?? 0) > 0
                            ? "text-orange-600 font-semibold"
                            : ""
                        }
                      >
                        {produto.stock_quantity ?? 0}
                      </span>
                      {(produto.min_stock ?? 0) > 0 && (
                        <span className="text-xs text-slate-500 ml-1">
                          / {produto.min_stock}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className={produto.status === "ativo" ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}>
                        {produto.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => handleEditProduto(produto)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredProdutos.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center h-24 text-slate-500">
                      {searchTerm ? "Nenhum produto encontrado" : "Nenhum produto cadastrado"}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <TablePagination total={filteredProdutos.length} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />
          </CardContent>
        </Card>

        {/* Dialog Form */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingProduto ? "Editar" : "Novo"} Produto</DialogTitle>
            </DialogHeader>
            <ProdutoForm
              produto={editingProduto}
              onSave={handleSaveProduto}
              onCancel={() => { setShowForm(false); setEditingProduto(null); }}
            />
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}