import { useState, useEffect } from "react";
import { Produto } from "@/entities/Produto";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Package } from "lucide-react";
import TablePagination from "../components/ui/TablePagination";

export default function RecepProdutosPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [produtos, setProdutos] = useState([]);
  const [filteredProdutos, setFilteredProdutos] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      const filtered = produtos.filter(p => 
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.category?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredProdutos(filtered);
    } else {
      setFilteredProdutos(produtos);
    }
  }, [searchTerm, produtos]);

  const loadData = async () => {
    try {
      const sessionUser = JSON.parse(sessionStorage.getItem('clinic_user'));
      setUser(sessionUser);
      
      if (sessionUser?.clinic_id) {
        const produtosData = await Produto.filter({ clinic_id: sessionUser.clinic_id, status: "ativo" }, "name");
        setProdutos(produtosData);
        setFilteredProdutos(produtosData);
      }
    } catch (error) {
      console.error("Erro ao carregar produtos:", error);
    }
    setLoading(false);
  };

  const formatCurrency = (value) => {
    return (value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const getCategoryLabel = (category) => {
    const labels = {
      medicamento: "Medicamento",
      suplemento: "Suplemento",
      cosmetico: "Cosmético",
      equipamento: "Equipamento",
      material: "Material",
      outros: "Outros"
    };
    return labels[category] || category;
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <Package className="w-6 h-6 text-orange-600" />
          <h1 className="text-3xl font-bold text-slate-900">Produtos</h1>
        </div>
        <p className="text-slate-600">Confira os produtos e preços da clínica</p>
      </div>

      {/* Stats */}
      <Card className="mb-6 bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <div className="text-3xl font-bold text-orange-900">{produtos.length}</div>
            <div>
              <p className="text-sm font-medium text-orange-700">Produtos Disponíveis</p>
              <p className="text-xs text-orange-600">Para consulta</p>
            </div>
          </div>
        </CardContent>
      </Card>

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
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produto</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead className="text-right">Preço</TableHead>
                  <TableHead className="text-center">Estoque</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProdutos.slice((currentPage - 1) * pageSize, currentPage * pageSize).map(produto => (
                  <TableRow key={produto.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-slate-900">{produto.name}</p>
                        {produto.barcode && (
                          <p className="text-xs text-slate-500">Cód: {produto.barcode}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {getCategoryLabel(produto.category)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <span className="font-bold text-slate-900">{formatCurrency(produto.price)}</span>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className={`font-semibold ${produto.stock_quantity > 0 ? "text-green-600" : "text-red-600"}`}>
                        {produto.stock_quantity || 0}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredProdutos.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center h-24 text-slate-500">
                      {searchTerm ? "Nenhum produto encontrado" : "Nenhum produto disponível"}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <TablePagination total={filteredProdutos.length} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}