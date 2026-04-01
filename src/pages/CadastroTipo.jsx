import React from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Stethoscope, Phone, ArrowLeft } from "lucide-react";

export default function CadastroTipoPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img
            src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692d8e32fd87168d02aa0b4d/99c649482_Medcorporate.png"
            alt="MED Corporate"
            className="w-20 h-20 object-contain mx-auto mb-4"
          />
          <h1 className="text-3xl font-bold text-gray-900">MED CORPORATE</h1>
          <p className="text-gray-500 mt-2">Selecione seu tipo de cadastro</p>
        </div>

        <Card className="shadow-2xl border-0 bg-white/95 backdrop-blur">
          <CardContent className="p-8 space-y-4">
            <button
              onClick={() => navigate(createPageUrl("AcessoClinica"))}
              className="w-full flex items-center gap-4 p-5 rounded-xl border-2 border-slate-200 hover:border-orange-400 hover:bg-orange-50 transition-all duration-200 text-left group"
            >
              <div className="w-14 h-14 rounded-full bg-orange-100 flex items-center justify-center group-hover:bg-orange-500 transition-colors duration-200 flex-shrink-0">
                <Phone className="w-7 h-7 text-orange-500 group-hover:text-white transition-colors duration-200" />
              </div>
              <div>
                <p className="font-semibold text-slate-900 text-base">Recepção</p>
                <p className="text-sm text-slate-500 mt-0.5">Atendente, recepcionista ou usuário administrativo da clínica</p>
              </div>
            </button>

            <Button
              variant="ghost"
              className="w-full text-slate-500 hover:text-slate-700 mt-2"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}