import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Download, Signature, Edit, Save, FileDown } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import EditHistoryPanel, { type EditHistoryEntry } from "./EditHistoryPanel";

export type AtestadoViewRecord = Record<string, unknown> & {
  patientName?: string;
  professionalName?: string;
  professionalCrm?: string;
  issue_date?: string;
  attest_type?: string;
  reason?: string;
  cid_code?: string;
  rest_days?: string | number;
  start_date?: string;
  end_date?: string;
  companion_name?: string;
  companion_relationship?: string;
  additional_observations?: string;
  is_signed?: boolean;
  signature_data?: string;
  signed_at?: string;
  status?: string;
  edit_history?: unknown;
  notes?: string;
};

type ClinicLite = { name?: string };

type ClinicEditFields = {
  reason: string;
  cid_code: string;
  additional_observations: string;
  notes: string;
};

type AtestadoViewerProps = {
  atestado: AtestadoViewRecord | null | undefined;
  clinic?: ClinicLite | null;
  onClose: () => void;
  readOnly?: boolean;
  onEdit?: (a: AtestadoViewRecord) => void;
  onSign?: (a: AtestadoViewRecord) => void;
  onCancelAtestado?: (a: AtestadoViewRecord) => void;
  onUpdate?: () => void;
  userType?: string;
  onClinicEdit?: (original: AtestadoViewRecord, updated: AtestadoViewRecord) => void;
};

export default function AtestadoViewer({
  atestado,
  clinic,
  onClose,
  readOnly = false,
  onEdit,
  onSign,
  userType = "clinica",
  onClinicEdit,
}: AtestadoViewerProps) {
  const [clinicEditMode, setClinicEditMode] = useState(false);
  const [clinicEditData, setClinicEditData] = useState<ClinicEditFields>({
    reason: "",
    cid_code: "",
    additional_observations: "",
    notes: "",
  });

  if (!atestado) return null;

  const {
    patientName, professionalName, professionalCrm,
    issue_date, attest_type, reason, cid_code, rest_days,
    start_date, end_date, companion_name, companion_relationship,
    additional_observations, is_signed, signature_data, signed_at, status,
    edit_history
  } = atestado;

  const clinicName = clinic?.name || "Clínica Médica";

  const getTypeName = (type: string | undefined) => {
    const types: Record<string, string> = {
      comparecimento: "Comparecimento",
      afastamento: "Afastamento",
      acompanhamento: "Acompanhamento",
    };
    return (type && types[type]) || type || "";
  };

  const getAtestadoText = () => {
    const safeFormat = (dateString: string | undefined) => {
      try {
        return dateString
          ? format(new Date(dateString + "T00:00:00"), "dd/MM/yyyy", { locale: ptBR })
          : "";
      } catch {
        return "";
      }
    };
    if (attest_type === "comparecimento") return `Atesto para os devidos fins que o(a) paciente ${patientName || ''} compareceu a esta unidade de saúde na data de hoje.`;
    if (attest_type === "afastamento") {
      const s = safeFormat(start_date) || safeFormat(issue_date);
      const e = safeFormat(end_date);
      return `Atesto que o(a) paciente ${patientName || ''} necessita de ${rest_days || 'X'} dia(s) de afastamento${e ? `, no período de ${s} a ${e}` : `, a partir de ${s}`}.`;
    }
    if (attest_type === "acompanhamento") return `Atesto que o(a) paciente ${patientName || ''} esteve sob meus cuidados nesta data, necessitando ser acompanhado(a) por ${companion_name || ''}${companion_relationship ? ` (${companion_relationship})` : ''}.`;
    return "";
  };

  const handlePrint = () => {
    const escapeHtml = (unsafe: unknown) => {
      if (typeof unsafe !== "string") return unsafe || "";
      return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    };
    const safeFmt = (d: string | undefined, fmt: string, iso = false) => {
      try {
        return d ? format(iso ? new Date(d) : new Date(d + "T00:00:00"), fmt, { locale: ptBR }) : "";
      } catch {
        return "";
      }
    };
    let attestText = "";
    if (attest_type === "comparecimento") attestText = `Atesto que o(a) paciente ${escapeHtml(patientName)} compareceu à consulta médica nesta data.`;
    else if (attest_type === "afastamento") {
      const s = safeFmt(start_date, "dd/MM/yyyy") || safeFmt(issue_date, "dd/MM/yyyy");
      const e = safeFmt(end_date, "dd/MM/yyyy");
      attestText = `Atesto que o(a) paciente ${escapeHtml(patientName)} deverá permanecer afastado(a) de suas atividades habituais por ${rest_days || 'X'} dia(s)${e ? `, no período de ${s} a ${e}` : `, a partir de ${s}`}.`;
    } else if (attest_type === "acompanhamento") {
      attestText = `Atesto que o(a) paciente ${escapeHtml(patientName)} necessita de acompanhante${companion_name ? `, sendo acompanhado(a) por ${escapeHtml(companion_name)}${companion_relationship ? ` (${escapeHtml(companion_relationship)})` : ''}` : ''}.`;
    }
    const printContent = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Atestado</title><style>body{font-family:Arial,sans-serif;margin:0;padding:20px;line-height:1.8;color:#333}.header{text-align:center;border-bottom:2px solid #333;padding-bottom:20px;margin-bottom:40px}.clinic-name{font-size:28px;font-weight:bold;color:#2563eb}.attest-title{text-align:center;font-size:24px;font-weight:bold;color:#1e40af;margin:40px 0 30px;text-transform:uppercase;letter-spacing:2px}.attest-content{text-align:justify;font-size:16px;line-height:2.2;margin:40px 0;padding:30px;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0}.patient-info{background:#f0f9ff;padding:20px;border-radius:8px;margin-bottom:30px;border-left:4px solid #3b82f6}.signature-area{margin-top:80px;text-align:center}.signature-line{border-bottom:2px solid #333;width:350px;margin:40px auto 15px;display:block}.date{text-align:center;margin-top:50px;font-weight:bold}@media print{@page{size:A4;margin:1.5cm}body{margin:0;padding:0;font-size:11pt;-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body><div class="header"><div class="clinic-name">${escapeHtml(clinicName)}</div></div><div class="attest-title">Atestado Médico</div><div class="patient-info"><p><strong>Paciente:</strong> ${escapeHtml(patientName)}</p><p><strong>Data:</strong> ${safeFmt(issue_date, "dd/MM/yyyy")}</p><p><strong>Tipo:</strong> ${getTypeName(attest_type)}</p></div><div class="attest-content"><p>${attestText}</p>${reason ? `<p><strong>Motivo:</strong> ${escapeHtml(reason)}</p>` : ''}${cid_code ? `<p><strong>CID:</strong> ${escapeHtml(cid_code)}</p>` : ''}</div><div class="signature-area">${is_signed ? `<p><strong>✅ Assinado digitalmente por:</strong></p><p style="font-size:18px;font-weight:bold;">${escapeHtml(signature_data)}</p><p><small>Assinado em: ${safeFmt(signed_at, "dd/MM/yyyy 'às' HH:mm", true)}</small></p>` : `<div class="signature-line"></div><p>${escapeHtml(professionalName)}</p><p>CRM ${escapeHtml(professionalCrm)}</p>`}</div><div class="date"><p>${format(new Date(), "dd/MM/yyyy", { locale: ptBR })}</p></div><script>window.onload=function(){setTimeout(()=>{window.print();window.close();},500);}</script></body></html>`;
    const w = window.open('', '_blank', 'width=800,height=900,scrollbars=yes');
    if (w) { w.document.write(printContent); w.document.close(); }
    else alert("Pop-ups bloqueados! Por favor, permita pop-ups para imprimir.");
  };

  const handleDownloadPDF = async () => {
    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF('p', 'mm', 'a4');
      const pageHeight = doc.internal.pageSize.getHeight();
      const pageWidth = doc.internal.pageSize.getWidth();
      let yPosition = 15;

      // Cabeçalho
      doc.setFontSize(20);
      doc.setTextColor(37, 99, 235);
      doc.text(clinicName, pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 10;

      // Título
      doc.setFontSize(16);
      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "bold");
      doc.text('ATESTADO MÉDICO', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 15;

      // Dados
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(0, 0, 0);
      doc.text(`Paciente: ${patientName ?? ""}`, 15, yPosition);
      yPosition += 6;
      doc.text(
        `Data de Emissão: ${format(new Date(String(issue_date) + "T00:00:00"), "dd/MM/yyyy", { locale: ptBR })}`,
        15,
        yPosition
      );
      yPosition += 6;
      doc.text(`Tipo: ${getTypeName(attest_type)}`, 15, yPosition);
      yPosition += 10;

      // Conteúdo do atestado
      doc.setFont("helvetica", "bold");
      doc.text('Descrição:', 15, yPosition);
      yPosition += 6;
      doc.setFont("helvetica", "normal");
      const attestContent = getAtestadoText();
      const splitContent = doc.splitTextToSize(attestContent, 180);
      doc.text(splitContent, 15, yPosition);
      yPosition += splitContent.length * 5 + 5;

      if (reason) {
        if (yPosition > pageHeight - 50) {
          doc.addPage();
          yPosition = 15;
        }
        doc.setFont("helvetica", "bold");
        doc.text('Motivo:', 15, yPosition);
        yPosition += 6;
        doc.setFont("helvetica", "normal");
        const splitReason = doc.splitTextToSize(reason, 180);
        doc.text(splitReason, 15, yPosition);
        yPosition += splitReason.length * 5 + 5;
      }

      if (cid_code) {
        doc.text(`CID: ${cid_code}`, 15, yPosition);
        yPosition += 6;
      }

      // Assinatura
      if (yPosition > pageHeight - 40) {
        doc.addPage();
        yPosition = 15;
      }
      
      yPosition += 20;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text('Assinatura Digital', 15, yPosition);
      yPosition += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(12);
      doc.setTextColor(0, 100, 0);
      doc.text(String(signature_data ?? ""), 15, yPosition);
      yPosition += 8;

      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text(
        `Assinado em: ${format(new Date(String(signed_at)), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}`,
        15,
        yPosition
      );

      const filename = `atestado_${String(patientName ?? "").replace(/\s+/g, "_")}_${format(new Date(String(issue_date) + "T00:00:00"), "ddMMyyyy", { locale: ptBR })}.pdf`;
      doc.save(filename);
    } catch (error) {
      console.error("Erro ao gerar PDF:", error);
      alert("Erro ao gerar PDF do atestado.");
    }
  };

  const getStatusBadge = (s: string | undefined) => {
    switch (s) {
      case "assinado": return "bg-green-100 text-green-800 border border-green-200";
      case "rascunho": return "bg-yellow-100 text-yellow-800 border border-yellow-200";
      case "cancelado": return "bg-red-100 text-red-800 border border-red-200";
      default: return "bg-gray-100 text-gray-800 border border-gray-200";
    }
  };

  // Clinic inline edit form
  const handleStartClinicEdit = () => {
    setClinicEditData({
      reason: reason || "",
      cid_code: cid_code || "",
      additional_observations: additional_observations || "",
      notes: atestado.notes || ""
    });
    setClinicEditMode(true);
  };

  const handleClinicEditSave = () => {
    const updatedData = { ...atestado, ...clinicEditData };
    delete updatedData.patientName;
    delete updatedData.professionalName;
    delete updatedData.professionalCrm;
    setClinicEditMode(false);
    onClinicEdit?.(atestado, updatedData as AtestadoViewRecord);
  };

  const canEdit = userType === "profissional" && !readOnly;
  const canClinicEdit = false;
  const canAdminEdit = false;
  const isPatient = userType === "patient" || readOnly;

  return (
    <div className="flex flex-col h-full max-h-[85vh]">
      {/* Action Buttons */}
      <div className="flex-shrink-0 p-4 border-b flex items-center justify-between gap-2 bg-slate-50 flex-wrap">
        <div className="flex items-center gap-4">
          <h3 className="text-lg font-semibold">Visualizar Atestado</h3>
          <Badge className={getStatusBadge(status)}>{status}</Badge>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Profissional: pode editar rascunho e assinar */}
          {canEdit && status === 'rascunho' && (
            <>
              <Button variant="outline" size="sm" onClick={() => onEdit?.(atestado)}>
                <Edit className="w-4 h-4 mr-2" /> Editar
              </Button>
              <Button size="sm" onClick={() => onSign?.(atestado)} className="bg-purple-600 hover:bg-purple-700">
                <Signature className="w-4 h-4 mr-2" /> Assinar
              </Button>
            </>
          )}

          {/* Clínica: pode editar (qualquer status exceto cancelado), com motivo */}
          {canClinicEdit && !clinicEditMode && status !== 'cancelado' && (
            <Button variant="outline" size="sm" onClick={handleStartClinicEdit}>
              <Edit className="w-4 h-4 mr-2" /> Editar
            </Button>
          )}
          {canClinicEdit && clinicEditMode && (
            <>
              <Button size="sm" onClick={handleClinicEditSave} className="bg-green-600 hover:bg-green-700">
                <Save className="w-4 h-4 mr-2" /> Salvar Edição
              </Button>
              <Button variant="outline" size="sm" onClick={() => setClinicEditMode(false)}>Cancelar</Button>
            </>
          )}

          {/* Admin/Superadmin: pode editar */}
          {canAdminEdit && !clinicEditMode && status !== 'cancelado' && (
            <Button variant="outline" size="sm" onClick={handleStartClinicEdit}>
              <Edit className="w-4 h-4 mr-2" /> Editar
            </Button>
          )}
          {canAdminEdit && clinicEditMode && (
            <>
              <Button size="sm" onClick={handleClinicEditSave} className="bg-green-600 hover:bg-green-700">
                <Save className="w-4 h-4 mr-2" /> Salvar Edição
              </Button>
              <Button variant="outline" size="sm" onClick={() => setClinicEditMode(false)}>Cancelar</Button>
            </>
          )}

          {status === 'assinado' && (
            <>
              <Button size="sm" onClick={handleDownloadPDF} className="bg-green-600 hover:bg-green-700"><FileDown className="w-4 h-4 mr-2" /> Baixar PDF</Button>
              <Button size="sm" onClick={handlePrint}><Download className="w-4 h-4 mr-2" /> Imprimir</Button>
            </>
          )}
          <Button variant="outline" size="sm" onClick={onClose}>Fechar</Button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-grow overflow-y-auto p-6">
        <header className="text-center mb-8">
          <h1 className="text-3xl font-bold text-blue-700">{clinicName}</h1>
          <h2 className="text-2xl font-semibold mt-4">ATESTADO MÉDICO</h2>
        </header>

        <section className="mb-6 p-4 border rounded-lg bg-slate-50">
          <p><strong>Paciente:</strong> {patientName}</p>
          <p><strong>Data de Emissão:</strong> {format(new Date(issue_date + 'T00:00:00'), "dd/MM/yyyy", { locale: ptBR })}</p>
          <p><strong>Tipo:</strong> {getTypeName(attest_type)}</p>
        </section>

        {/* Inline edit mode for clinic/admin */}
        {clinicEditMode ? (
          <section className="mb-6 space-y-4 p-4 border-2 border-orange-200 rounded-lg bg-orange-50">
            <p className="text-sm font-semibold text-orange-700">Modo de edição — preencha o motivo ao salvar.</p>
            <div>
              <Label>Motivo/Justificativa</Label>
              <Textarea value={clinicEditData.reason} onChange={(e) => setClinicEditData(p => ({ ...p, reason: e.target.value }))} className="mt-1 h-20" />
            </div>
            <div>
              <Label>Código CID</Label>
              <Input value={clinicEditData.cid_code} onChange={(e) => setClinicEditData(p => ({ ...p, cid_code: e.target.value }))} className="mt-1" />
            </div>
            <div>
              <Label>Observações Adicionais</Label>
              <Textarea value={clinicEditData.additional_observations} onChange={(e) => setClinicEditData(p => ({ ...p, additional_observations: e.target.value }))} className="mt-1 h-20" />
            </div>
            <div>
              <Label>Observações Internas</Label>
              <Textarea value={clinicEditData.notes} onChange={(e) => setClinicEditData(p => ({ ...p, notes: e.target.value }))} className="mt-1 h-16" />
            </div>
          </section>
        ) : (
          <>
            <section className="mb-6 text-lg text-justify leading-relaxed">
              <p>{getAtestadoText()}</p>
              {reason && <p className="mt-4"><strong>Motivo:</strong> {reason}</p>}
              {cid_code && <p className="mt-2"><strong>CID:</strong> {cid_code}</p>}
            </section>
            {additional_observations && (
              <section className="mb-6">
                <h3 className="text-xl font-semibold mb-2 border-b pb-2">Observações Adicionais</h3>
                <p className="whitespace-pre-wrap">{additional_observations}</p>
              </section>
            )}
          </>
        )}

        <footer className="mt-16 text-center">
          {is_signed ? (
            <div>
              <p className="font-bold text-green-600">✅ Assinado digitalmente</p>
              <p className="text-lg font-semibold">{signature_data}</p>
              <p className="text-sm text-slate-500">
                Em: {format(new Date(String(signed_at ?? "")), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
              </p>
            </div>
          ) : (
            <div>
              <div className="w-80 h-px bg-slate-400 mx-auto mt-16"></div>
              <p className="font-semibold mt-2">{professionalName}</p>
              <p className="text-sm text-slate-600">CRM {professionalCrm}</p>
            </div>
          )}
        </footer>

        {/* Histórico de edições — visível para profissional, clínica, admin, superadmin */}
        {!isPatient && (
          <EditHistoryPanel editHistory={edit_history as EditHistoryEntry[] | undefined} />
        )}
      </div>
    </div>
  );
}