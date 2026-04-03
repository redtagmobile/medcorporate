import { Button } from "@/components/ui/button";
import { Download, Signature, Edit, XCircle, FileDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
type MedicationRow = {
  name?: string;
  dosage?: string;
  frequency?: string;
  duration?: string;
  instructions?: string;
};

export type ReceitaViewRecord = Record<string, unknown> & {
  id?: string;
  patientName?: string;
  professionalName?: string;
  professionalCrm?: string;
  prescription_date?: string;
  diagnosis?: string;
  medications?: MedicationRow[];
  general_instructions?: string;
  is_signed?: boolean;
  signature_data?: string;
  signed_at?: string;
  status?: string;
};

type ClinicInfo = {
  name?: string;
  phone?: string;
  email?: string;
  address?: { street?: string; number?: string; city?: string; state?: string };
};

type ProfessionalLite = { signature_url?: string };

type ReceitaViewerProps = {
  receita: ReceitaViewRecord | null | undefined;
  clinic?: ClinicInfo | null;
  professional?: ProfessionalLite | null;
  onClose: () => void;
  onUpdate?: () => void;
  readOnly?: boolean;
  onEdit?: (r: ReceitaViewRecord) => void;
  onSign?: (r: ReceitaViewRecord) => void;
  onCancelReceita?: (r: ReceitaViewRecord) => void;
};

export default function ReceitaViewer({
  receita,
  clinic,
  onClose,
  readOnly = false,
  onEdit,
  onSign,
  onCancelReceita,
}: ReceitaViewerProps) {
  if (!receita) return null;

  const {
    patientName,
    professionalName,
    professionalCrm,
    prescription_date,
    diagnosis,
    medications,
    general_instructions,
    is_signed,
    signature_data,
    signed_at,
    status
  } = receita;

  const clinicName = clinic?.name || "Clínica Médica";

  const handlePrint = () => {
    const printContent = generatePrintContent();
    const printWindow = window.open('', '_blank', 'width=800,height=900,scrollbars=yes');
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
    } else {
      alert("Pop-ups bloqueados! Por favor, permita pop-ups para imprimir a receita.");
    }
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

      // Info clínica
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      if (clinic?.phone || clinic?.email) {
        const clinicInfo = [clinic?.phone, clinic?.email].filter(Boolean).join(' | ');
        doc.text(clinicInfo, pageWidth / 2, yPosition, { align: 'center' });
        yPosition += 5;
      }
      yPosition += 5;

      // Dados do paciente
      doc.setFontSize(12);
      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "bold");
      doc.text('Dados do Paciente', 15, yPosition);
      yPosition += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.text(`Paciente: ${patientName ?? ""}`, 15, yPosition);
      yPosition += 6;
      doc.text(
        `Data: ${format(new Date(String(prescription_date) + "T00:00:00"), "dd/MM/yyyy", { locale: ptBR })}`,
        15,
        yPosition
      );
      yPosition += 6;
      if (diagnosis) {
        doc.text(`Diagnóstico: ${diagnosis}`, 15, yPosition);
        yPosition += 6;
      }
      yPosition += 5;

      // Medicamentos
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text('Medicamentos Prescritos', 15, yPosition);
      yPosition += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      if (medications && medications.length > 0) {
        medications.forEach((med: MedicationRow, idx: number) => {
          if (yPosition > pageHeight - 40) {
            doc.addPage();
            yPosition = 15;
          }
          doc.text(`${idx + 1}. ${med.name}`, 15, yPosition);
          yPosition += 5;
          if (med.dosage) {
            doc.text(`   Dosagem: ${med.dosage}`, 15, yPosition);
            yPosition += 4;
          }
          if (med.frequency) {
            doc.text(`   Frequência: ${med.frequency}`, 15, yPosition);
            yPosition += 4;
          }
          if (med.duration) {
            doc.text(`   Duração: ${med.duration}`, 15, yPosition);
            yPosition += 4;
          }
        });
      }
      yPosition += 5;

      // Orientações
      if (general_instructions) {
        if (yPosition > pageHeight - 50) {
          doc.addPage();
          yPosition = 15;
        }
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text('Orientações Gerais', 15, yPosition);
        yPosition += 8;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        const splitInstructions = doc.splitTextToSize(general_instructions, 180);
        doc.text(splitInstructions, 15, yPosition);
        yPosition += splitInstructions.length * 5 + 5;
      }

      // Assinatura
      if (yPosition > pageHeight - 40) {
        doc.addPage();
        yPosition = 15;
      }
      
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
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

      const filename = `receita_${String(patientName ?? "").replace(/\s+/g, "_")}_${format(new Date(String(prescription_date) + "T00:00:00"), "ddMMyyyy", { locale: ptBR })}.pdf`;
      doc.save(filename);
    } catch (error) {
      console.error("Erro ao gerar PDF:", error);
      alert("Erro ao gerar PDF da receita.");
    }
  };

  const generatePrintContent = () => {
    const escapeHtml = (unsafe: unknown): string => {
      if (typeof unsafe !== "string") return String(unsafe ?? "");
      return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    };

    const printablePatientName = escapeHtml(patientName);
    const printablePrescriptionDate = format(
      new Date(String(prescription_date) + "T00:00:00"),
      "dd/MM/yyyy",
      { locale: ptBR }
    );
    const printableDiagnosis = diagnosis ? `<p><strong>Diagnóstico:</strong> ${escapeHtml(diagnosis)}</p>` : '';
    const printableProfessionalName = escapeHtml(professionalName);
    const printableProfessionalCrm = escapeHtml(professionalCrm);
    const printableSignedAt = is_signed && signed_at ? format(new Date(signed_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }) : '';
    const printableSignatureData = is_signed ? `<p style="font-size: 18px; font-weight: bold; text-align: center;">${escapeHtml(signature_data)}</p>` : '';
    const printableGeneralInstructions = general_instructions ? escapeHtml(general_instructions).replace(/\n/g, '<br>') : '';
    const currentDate = format(new Date(), "dd/MM/yyyy", { locale: ptBR });

    const clinicPhone = escapeHtml(clinic?.phone || '');
    const clinicEmail = escapeHtml(clinic?.email || '');
    const clinicAddressStreet = escapeHtml(clinic?.address?.street || '');
    const clinicAddressNumber = escapeHtml(clinic?.address?.number || '');
    const clinicAddressCity = escapeHtml(clinic?.address?.city || '');
    const clinicAddressState = escapeHtml(clinic?.address?.state || '');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Receita Médica - ${printablePatientName}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; padding: 20px; line-height: 1.6; color: #333; }
          .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
          .clinic-name { font-size: 28px; font-weight: bold; color: #2563eb; margin-bottom: 5px; }
          .clinic-info { font-size: 14px; color: #666; margin-top: 5px; }
          .patient-info { background: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 30px; border: 1px solid #e2e8f0; }
          .patient-info h3 { margin-top: 0; color: #1e40af; border-bottom: 1px solid #cbd5e1; padding-bottom: 10px; }
          .medications { margin-bottom: 30px; }
          .medications h3 { color: #1e40af; border-bottom: 2px solid #3b82f6; padding-bottom: 10px; }
          .medication { border: 1px solid #e2e8f0; margin-bottom: 15px; padding: 20px; border-radius: 8px; background: #fafafa; }
          .medication-name { font-weight: bold; font-size: 18px; color: #1e40af; margin-bottom: 10px; }
          .medication-details p { margin: 5px 0; padding-left: 10px; }
          .general-instructions { background: #f0f9ff; padding: 20px; border-radius: 8px; border-left: 4px solid #3b82f6; margin-bottom: 30px; }
          .general-instructions h3 { margin-top: 0; color: #1e40af; }
          .signature-area { margin-top: 50px; text-align: center; page-break-inside: avoid; }
          .signature-line { border-bottom: 2px solid #333; width: 300px; margin: 30px auto 15px auto; display: block; }
          .signature-info { text-align: center; margin-top: 15px; font-weight: bold; }
          .date { text-align: right; margin-top: 30px; font-weight: bold; }
          @media print {
            @page { size: A4; margin: 1cm; }
            body { margin: 0; padding: 0; font-size: 10pt; line-height: 1.3; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .header { padding-bottom: 10px; margin-bottom: 20px; }
            .clinic-name { font-size: 22pt; }
            .clinic-info { font-size: 9pt; }
            .patient-info, .medications, .general-instructions { margin-bottom: 15px; padding: 12px; background: #fff !important; }
            h3 { font-size: 13pt; padding-bottom: 6px; }
            .medication { padding: 8px 12px; margin-bottom: 8px; page-break-inside: avoid; }
            .medication-name { font-size: 11pt; margin-bottom: 4px; }
            .medication-details p { margin: 2px 0; }
            .general-instructions { border: 1px solid #ccc; }
            .signature-area { margin-top: 30px; text-align: center; }
            .signature-line { width: 250px; margin: 20px auto 10px auto; }
            .date { margin-top: 20px; }
            .signature-info p, .signature-area p { margin: 2px 0; }
            .signature-area p small { font-size: 8pt; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="clinic-name">${escapeHtml(clinicName)}</div>
          <div class="clinic-info">
            ${clinicPhone ? `Tel: ${clinicPhone}` : ''} ${clinicEmail ? `| Email: ${clinicEmail}` : ''}
            ${clinicAddressStreet && clinicAddressNumber && clinicAddressCity ? `<br>${clinicAddressStreet}, ${clinicAddressNumber} - ${clinicAddressCity}${clinicAddressState ? `, ${clinicAddressState}` : ''}` : ''}
          </div>
        </div>
        <div class="patient-info">
          <h3>📋 Dados do Paciente</h3>
          <p><strong>Nome:</strong> ${printablePatientName}</p>
          <p><strong>Data da Prescrição:</strong> ${printablePrescriptionDate}</p>
          ${printableDiagnosis}
        </div>
        <div class="medications">
          <h3>💊 Medicamentos Prescritos</h3>
          ${(medications ?? []).length > 0 ? (medications ?? []).map((med: MedicationRow, index: number) => `
            <div class="medication">
              <div class="medication-name">${index + 1}. ${escapeHtml(med.name)}</div>
              <div class="medication-details">
                ${med.dosage ? `<p><strong>Dosagem:</strong> ${escapeHtml(med.dosage)}</p>` : ''}
                ${med.frequency ? `<p><strong>Frequência:</strong> ${escapeHtml(med.frequency)}</p>` : ''}
                ${med.duration ? `<p><strong>Duração:</strong> ${escapeHtml(med.duration)}</p>` : ''}
                ${med.instructions ? `<p><strong>Instruções:</strong> ${escapeHtml(med.instructions)}</p>` : ''}
              </div>
            </div>
          `).join('') : '<p style="text-align: center; color: #666;">Nenhum medicamento prescrito</p>'}
        </div>
        ${general_instructions ? `
          <div class="general-instructions">
            <h3>📝 Orientações Gerais</h3>
            <p>${printableGeneralInstructions}</p>
          </div>
        ` : ''}
        <div class="signature-area">
          ${is_signed ? `
            <p><strong>✅ Assinado digitalmente por:</strong></p>
            ${printableSignatureData}
            <p><small>Assinado em: ${printableSignedAt}</small></p>
          ` : `
            <div class="signature-line"></div>
            <div class="signature-info">
              <p>${printableProfessionalName}</p>
              <p>CRM ${printableProfessionalCrm}</p>
            </div>
          `}
        </div>
        <div class="date">
          <p>${currentDate}</p>
        </div>
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
              window.close();
            }, 500);
          }
        </script>
      </body>
      </html>
    `;
  };

  const getStatusBadge = (status: string | undefined) => {
    let colorClass = "";
    let statusText = "";
    switch (status) {
      case "assinada":
        colorClass = "bg-green-100 text-green-800 border border-green-200";
        statusText = "Assinada";
        break;
      case "rascunho":
        colorClass = "bg-yellow-100 text-yellow-800 border border-yellow-200";
        statusText = "Rascunho";
        break;
      case "cancelada":
        colorClass = "bg-red-100 text-red-800 border border-red-200";
        statusText = "Cancelada";
        break;
      default:
        colorClass = "bg-gray-100 text-gray-800 border border-gray-200";
        statusText = "Desconhecido";
    }
    return <Badge className={colorClass}>{statusText}</Badge>;
  };

  return (
    <div className="flex flex-col h-full max-h-[85vh]">
      {/* Botões de Ação */}
      <div className="flex-shrink-0 p-4 border-b flex items-center justify-between gap-2 bg-slate-50">
        <div className="flex items-center gap-4">
            <h3 className="text-lg font-semibold">Visualizar Receita</h3>
            {getStatusBadge(status)}
        </div>
        <div className="flex items-center gap-2">
          {!readOnly && status === 'rascunho' && (
            <>
              <Button variant="outline" size="sm" onClick={() => onEdit?.(receita)}><Edit className="w-4 h-4 mr-2" /> Editar</Button>
              {onSign && <Button size="sm" onClick={() => onSign(receita)} className="bg-purple-600 hover:bg-purple-700"><Signature className="w-4 h-4 mr-2" /> Assinar</Button>}
            </>
          )}
          {status === 'assinada' && (
            <>
              <Button size="sm" onClick={handleDownloadPDF} className="bg-green-600 hover:bg-green-700"><FileDown className="w-4 h-4 mr-2" /> Baixar PDF</Button>
              <Button size="sm" onClick={handlePrint}><Download className="w-4 h-4 mr-2" /> Imprimir</Button>
            </>
          )}
          {!readOnly && status !== 'cancelada' && (
            <Button variant="destructive" size="sm" onClick={() => onCancelReceita?.(receita)}><XCircle className="w-4 h-4 mr-2" /> Cancelar</Button>
          )}
           <Button variant="outline" size="sm" onClick={onClose}>Fechar</Button>
        </div>
      </div>
      
      {/* Conteúdo da Receita */}
      <div className="flex-grow overflow-y-auto p-6">
        {/* Cabeçalho */}
        <header className="text-center mb-8">
          <h1 className="text-3xl font-bold text-blue-700">{clinicName}</h1>
        </header>

        {/* Dados do Paciente */}
        <section className="mb-6 p-4 border rounded-lg bg-slate-50">
          <h2 className="text-xl font-semibold mb-2 border-b pb-2">Dados do Paciente</h2>
          <p><strong>Paciente:</strong> {patientName}</p>
          <p><strong>Data da Prescrição:</strong> {format(new Date(prescription_date + 'T00:00:00'), "dd/MM/yyyy", { locale: ptBR })}</p>
          {diagnosis && <p><strong>Diagnóstico:</strong> {diagnosis}</p>}
        </section>

        {/* Medicamentos */}
        <section className="mb-6">
          <h2 className="text-xl font-semibold mb-3 border-b pb-2">Medicamentos Prescritos</h2>
          <div className="space-y-4">
            {medications && medications.length > 0 ? medications.map((med: MedicationRow, index: number) => (
              <div key={index} className="p-4 border rounded-lg">
                <p className="font-bold text-md text-blue-800">{index + 1}. {med.name}</p>
                <div className="pl-4 text-sm text-slate-700">
                  {med.dosage && <p><strong>Dosagem:</strong> {med.dosage}</p>}
                  {med.frequency && <p><strong>Frequência:</strong> {med.frequency}</p>}
                  {med.duration && <p><strong>Duração:</strong> {med.duration}</p>}
                  {med.instructions && <p><strong>Instruções:</strong> {med.instructions}</p>}
                </div>
              </div>
            )) : <p className="text-slate-500">Nenhum medicamento prescrito.</p>}
          </div>
        </section>

        {/* Orientações Gerais */}
        {general_instructions && (
          <section className="mb-6">
            <h2 className="text-xl font-semibold mb-2 border-b pb-2">Orientações Gerais</h2>
            <p className="whitespace-pre-wrap">{general_instructions}</p>
          </section>
        )}

        {/* Assinatura */}
        <footer className="mt-12 text-center">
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
      </div>
    </div>
  );
}