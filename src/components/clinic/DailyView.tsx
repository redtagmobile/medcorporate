import type { MouseEvent } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { format, isSameDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Plus,
  Clock,
  User,
  Stethoscope,
  MoreHorizontal,
  Edit,
  X,
  Calendar,
  MessageCircle,
  Trash2,
} from "lucide-react";
import type {
  CalendarGridAppointment,
  CalendarProfessionalRef,
} from "./calendarViewTypes";

export type DailyViewProps = {
  currentDate: Date;
  appointments: CalendarGridAppointment[];
  professionals: CalendarProfessionalRef[];
  onEditAppointment: (a: CalendarGridAppointment) => void;
  onNewAppointment: (date: Date, time: string) => void;
  onCancelAppointment: (a: CalendarGridAppointment) => void;
  onRescheduleAppointment: (a: CalendarGridAppointment) => void;
  onSendReminder: (a: CalendarGridAppointment) => void;
  onStartAttendance: (a: CalendarGridAppointment) => void;
  onDeleteAppointment?: (a: CalendarGridAppointment) => void;
};

const timeSlots: string[] = (() => {
  const slots: string[] = [];
  for (let hour = 7; hour <= 19; hour++) {
    slots.push(`${hour.toString().padStart(2, "0")}:00`);
    if (hour < 19) {
      slots.push(`${hour.toString().padStart(2, "0")}:15`);
      slots.push(`${hour.toString().padStart(2, "0")}:30`);
      slots.push(`${hour.toString().padStart(2, "0")}:45`);
    }
  }
  return slots;
})();

export default function DailyView({
  currentDate,
  appointments,
  professionals,
  onEditAppointment,
  onNewAppointment,
  onCancelAppointment,
  onRescheduleAppointment,
  onSendReminder,
  onStartAttendance,
  onDeleteAppointment,
}: DailyViewProps) {
  const getAppointmentsForTime = (time: string) => {
    return appointments.filter((apt) => {
      if (!apt.appointment_date || !apt.appointment_time) return false;

      try {
        const aptDate = new Date(`${apt.appointment_date}T00:00:00`);
        const aptTime = apt.appointment_time;

        return isSameDay(aptDate, currentDate) && aptTime === time;
      } catch (error) {
        console.error("Erro ao processar data do agendamento:", error);
        return false;
      }
    });
  };

  const getStatusColor = (apt: CalendarGridAppointment) => {
    const { status, appointment_date, appointment_time } = apt;
    if (status === "concluido")
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    if (status === "cancelado")
      return "bg-red-100 text-red-800 border-red-200";
    if (status === "faltou")
      return "bg-orange-100 text-orange-800 border-orange-200";
    if (status === "em_andamento")
      return "bg-yellow-100 text-yellow-800 border-yellow-200";

    if (
      (status === "agendado" || status === "confirmado") &&
      appointment_date &&
      appointment_time
    ) {
      const [h, m] = appointment_time.split(":").map(Number);
      const aptDT = new Date(`${appointment_date}T00:00:00`);
      aptDT.setHours(h, m, 0, 0);
      if (Date.now() - aptDT.getTime() >= 24 * 60 * 60 * 1000) {
        return "bg-orange-100 text-orange-800 border-orange-200";
      }
    }

    if (status === "confirmado")
      return "bg-green-100 text-green-800 border-green-200";
    return "bg-slate-100 text-slate-800 border-slate-200";
  };

  const handleMenuAction = (
    action: string,
    appointment: CalendarGridAppointment,
    e: MouseEvent
  ) => {
    e.stopPropagation();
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
      case "delete":
        onDeleteAppointment?.(appointment);
        break;
    }
  };

  const isProfessionalView =
    professionals.length === 1 &&
    professionals[0]?.user_type === "professional";

  return (
    <Card className="shadow-lg">
      <CardHeader className="bg-slate-50 border-b">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Agenda do Dia
          </div>
          <div className="text-lg font-semibold text-blue-600">
            {format(currentDate, "EEEE, dd 'de' MMMM", { locale: ptBR })}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="max-h-[700px] overflow-y-auto">
          {timeSlots.map((time, index) => {
            const timeAppointments = getAppointmentsForTime(time);

            return (
              <div
                key={time}
                className={`flex border-b min-h-[50px] ${
                  index % 2 === 0 ? "bg-white" : "bg-slate-50/50"
                }`}
              >
                <div className="w-20 p-4 border-r bg-slate-100 flex items-start justify-center">
                  <span className="text-sm font-medium text-slate-600">
                    {time}
                  </span>
                </div>

                <div
                  className={`flex-1 p-4 transition-colors relative group ${
                    isProfessionalView
                      ? ""
                      : "hover:bg-blue-50/50 cursor-pointer"
                  }`}
                  onClick={() =>
                    !isProfessionalView && onNewAppointment(currentDate, time)
                  }
                >
                  {timeAppointments.length === 0 && !isProfessionalView && (
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="outline" size="sm">
                        <Plus className="w-4 h-4 mr-2" />
                        Novo Agendamento
                      </Button>
                    </div>
                  )}

                  <div className="space-y-2">
                    {timeAppointments.map((apt) => (
                      <div
                        key={apt.id}
                        className={`p-3 rounded-lg hover:shadow-md transition-all relative group/appointment border ${getStatusColor(apt)}`}
                      >
                        <div className="flex items-start justify-between">
                          <div
                            className={
                              isProfessionalView ? "flex-1" : "flex-1 cursor-pointer"
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!isProfessionalView) onEditAppointment(apt);
                            }}
                          >
                            <div className="font-semibold text-lg mb-1">
                              {apt.patientName}
                            </div>
                            <div className="text-sm opacity-90 mb-2">
                              {apt.serviceName}
                            </div>
                            <div className="flex items-center gap-2 text-xs opacity-75">
                              <User className="w-3 h-3" />
                              {apt.professionalName}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <Badge
                              variant="secondary"
                              className={getStatusColor(apt)}
                            >
                              {apt.status}
                            </Badge>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-6 p-0 text-white opacity-0 group-hover/appointment:opacity-100 hover:bg-white/20 transition-opacity"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <MoreHorizontal className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {(apt.status === "confirmado" ||
                                  apt.status === "em_andamento") && (
                                  <DropdownMenuItem
                                    onClick={(e) =>
                                      handleMenuAction(
                                        "startAttendance",
                                        apt,
                                        e
                                      )
                                    }
                                    className="cursor-pointer text-blue-600 focus:text-blue-600"
                                  >
                                    <Stethoscope className="w-4 h-4 mr-2" />
                                    {apt.status === "em_andamento"
                                      ? "Continuar Atendimento"
                                      : "Iniciar Atendimento"}
                                  </DropdownMenuItem>
                                )}
                                {!isProfessionalView && (
                                  <>
                                    <DropdownMenuItem
                                      onClick={(e) =>
                                        handleMenuAction("edit", apt, e)
                                      }
                                      className="cursor-pointer"
                                    >
                                      <Edit className="w-4 h-4 mr-2" />
                                      Editar
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={(e) =>
                                        handleMenuAction("reschedule", apt, e)
                                      }
                                      className="cursor-pointer"
                                    >
                                      <Calendar className="w-4 h-4 mr-2" />
                                      Remarcar
                                    </DropdownMenuItem>
                                  </>
                                )}
                                <DropdownMenuItem
                                  onClick={(e) =>
                                    handleMenuAction("sendReminder", apt, e)
                                  }
                                  className="cursor-pointer text-green-600 focus:text-green-600"
                                >
                                  <MessageCircle className="w-4 h-4 mr-2" />
                                  Lembrete
                                </DropdownMenuItem>
                                {!isProfessionalView && (
                                  <>
                                    <DropdownMenuItem
                                      onClick={(e) =>
                                        handleMenuAction("cancel", apt, e)
                                      }
                                      className="cursor-pointer text-red-600 focus:text-red-600"
                                    >
                                      <X className="w-4 h-4 mr-2" />
                                      Cancelar
                                    </DropdownMenuItem>
                                    {onDeleteAppointment ? (
                                      <DropdownMenuItem
                                        onClick={(e) =>
                                          handleMenuAction("delete", apt, e)
                                        }
                                        className="cursor-pointer text-red-700 focus:text-red-700 font-semibold"
                                      >
                                        <Trash2 className="w-4 h-4 mr-2" />
                                        Remover
                                      </DropdownMenuItem>
                                    ) : null}
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
