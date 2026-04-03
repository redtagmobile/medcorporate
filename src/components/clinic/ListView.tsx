import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  User,
  Stethoscope,
  Clock,
  MoreHorizontal,
  Edit,
  Calendar,
  X,
  DollarSign,
  MessageCircle,
} from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { ptBR } from "date-fns/locale";

export type ListViewAppointment = {
  id: string;
  status: string;
  patient_id?: string;
  professional_id?: string;
  service_id?: string;
  patientName?: string;
  serviceName?: string;
  professionalName?: string;
  appointment_date?: string;
  appointment_time?: string;
  total_price?: number | null;
  payment_status?: string;
  professionalColor?: string;
  _isReschedule?: boolean;
};

const isOverdue = (appointment: ListViewAppointment) => {
  if (
    appointment.status !== "agendado" &&
    appointment.status !== "confirmado"
  ) {
    return false;
  }
  const now = new Date();
  const aptDate = new Date(`${appointment.appointment_date}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (differenceInDays(today, aptDate) >= 2) return true;
  if (appointment.appointment_time) {
    const parts = appointment.appointment_time.split(":").map(Number);
    const hours = parts[0] ?? 0;
    const minutes = parts[1] ?? 0;
    const aptDateTime = new Date(`${appointment.appointment_date}T00:00:00`);
    aptDateTime.setHours(hours, minutes, 0, 0);
    return now.getTime() - aptDateTime.getTime() >= 60 * 60 * 1000;
  }
  return false;
};

export type ListViewProps = {
  appointments: ListViewAppointment[];
  onEditAppointment: (a: ListViewAppointment) => void;
  onCancelAppointment: (a: ListViewAppointment) => void;
  onRescheduleAppointment: (a: ListViewAppointment) => void;
  onSendReminder: (a: ListViewAppointment) => void;
  onStartAttendance: (a: ListViewAppointment) => void;
};

export default function ListView({
  appointments,
  onEditAppointment,
  onCancelAppointment,
  onRescheduleAppointment,
  onSendReminder,
  onStartAttendance,
}: ListViewProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "agendado":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "confirmado":
        return "bg-green-100 text-green-800 border-green-200";
      case "em_andamento":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "concluido":
        return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case "cancelado":
        return "bg-red-100 text-red-800 border-red-200";
      case "faltou":
        return "bg-orange-100 text-orange-800 border-orange-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const handleMenuAction = (
    action: string,
    appointment: ListViewAppointment
  ) => {
    switch (action) {
      case "edit":
        onEditAppointment(appointment);
        break;
      case "reschedule":
        onRescheduleAppointment(appointment);
        break;
      case "cancel":
        onCancelAppointment(appointment);
        break;
      case "sendReminder":
        onSendReminder(appointment);
        break;
      case "startAttendance":
        onStartAttendance(appointment);
        break;
    }
  };

  const isProfessionalView =
    typeof sessionStorage !== "undefined" &&
    sessionStorage.getItem("professional_user") !== null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <AnimatePresence>
        {appointments.map((appointment) => (
          <motion.div
            key={appointment.id}
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
          >
            <Card
              className={`h-full shadow-lg hover:shadow-xl transition-all duration-300 border-0 bg-white ${isOverdue(appointment) ? "ring-2 ring-orange-400" : ""}`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    {isOverdue(appointment) ? (
                      <span
                        className="w-3 h-3 rounded-full bg-orange-500 animate-pulse flex-shrink-0"
                        title="Agendamento pendente há 2+ dias"
                      />
                    ) : null}
                    <div>
                      <CardTitle className="text-lg">
                        {appointment.patientName}
                      </CardTitle>
                      <p className="text-sm text-slate-500 flex items-center gap-2 mt-1">
                        <Stethoscope className="w-4 h-4" />{" "}
                        {appointment.serviceName}
                      </p>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {(appointment.status === "confirmado" ||
                        appointment.status === "em_andamento") && (
                        <DropdownMenuItem
                          onClick={() =>
                            handleMenuAction("startAttendance", appointment)
                          }
                          className="cursor-pointer text-blue-600 focus:text-blue-600"
                        >
                          <Stethoscope className="w-4 h-4 mr-2" />
                          {appointment.status === "em_andamento"
                            ? "Continuar Atendimento"
                            : "Iniciar Atendimento"}
                        </DropdownMenuItem>
                      )}
                      {!isProfessionalView && (
                        <>
                          <DropdownMenuItem
                            onClick={() =>
                              handleMenuAction("edit", appointment)
                            }
                            className="cursor-pointer"
                          >
                            <Edit className="w-4 h-4 mr-2" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              handleMenuAction("reschedule", appointment)
                            }
                            className="cursor-pointer"
                          >
                            <Calendar className="w-4 h-4 mr-2" />
                            Remarcar
                          </DropdownMenuItem>
                        </>
                      )}
                      <DropdownMenuItem
                        onClick={() =>
                          handleMenuAction("sendReminder", appointment)
                        }
                        className="cursor-pointer text-green-600 focus:text-green-600"
                      >
                        <MessageCircle className="w-4 h-4 mr-2" />
                        Lembrete
                      </DropdownMenuItem>
                      {!isProfessionalView && (
                        <DropdownMenuItem
                          onClick={() =>
                            handleMenuAction("cancel", appointment)
                          }
                          className="cursor-pointer text-red-600 focus:text-red-600"
                        >
                          <X className="w-4 h-4 mr-2" />
                          Cancelar
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-slate-400" />
                    <span className="text-slate-600">
                      {appointment.professionalName}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-slate-400" />
                    <span className="text-slate-600">
                      {appointment.appointment_date
                        ? format(
                            new Date(
                              `${appointment.appointment_date}T00:00:00`
                            ),
                            "dd/MM/yyyy",
                            { locale: ptBR }
                          )
                        : "Data Indefinida"}{" "}
                      às {appointment.appointment_time}
                    </span>
                  </div>
                  {appointment.total_price != null && (
                    <div className="flex items-center gap-2 font-semibold">
                      <DollarSign className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-700">
                        R${" "}
                        {Number(appointment.total_price).toLocaleString(
                          "pt-BR",
                          { minimumFractionDigits: 2 }
                        )}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-center pt-4 border-t">
                  <Badge className={getStatusColor(appointment.status)}>
                    {appointment.status}
                  </Badge>
                  <Badge variant="outline" className="capitalize">
                    {appointment.payment_status}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </AnimatePresence>

      {appointments.length === 0 && (
        <div className="col-span-full text-center py-12 text-slate-500">
          <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold">
            Nenhum agendamento encontrado
          </h3>
          <p>Tente ajustar os filtros ou cadastre um novo agendamento.</p>
        </div>
      )}
    </div>
  );
}
