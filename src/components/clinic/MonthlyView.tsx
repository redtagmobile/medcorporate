import type { MouseEvent } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  format,
  isSameDay,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  isSameMonth,
} from "date-fns";
import { Plus, Calendar, MoreHorizontal, Edit, X, MessageCircle, Stethoscope } from "lucide-react";
import type {
  CalendarGridAppointment,
  CalendarProfessionalRef,
} from "./calendarViewTypes";

export type MonthlyViewProps = {
  currentDate: Date;
  appointments: CalendarGridAppointment[];
  professionals: CalendarProfessionalRef[];
  onEditAppointment: (a: CalendarGridAppointment) => void;
  onNewAppointment: (date: Date) => void;
  onCancelAppointment: (a: CalendarGridAppointment) => void;
  onRescheduleAppointment: (a: CalendarGridAppointment) => void;
  onSendReminder: (a: CalendarGridAppointment) => void;
  onStartAttendance: (a: CalendarGridAppointment) => void;
  onDeleteAppointment?: (a: CalendarGridAppointment) => void;
};

export default function MonthlyView({
  currentDate,
  appointments,
  professionals,
  onEditAppointment,
  onNewAppointment,
  onCancelAppointment,
  onRescheduleAppointment,
  onSendReminder,
  onStartAttendance,
  onDeleteAppointment: _onDeleteAppointment,
}: MonthlyViewProps) {
  void _onDeleteAppointment;
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days: Date[] = [];
  let day = startDate;
  while (day <= endDate) {
    days.push(day);
    day = addDays(day, 1);
  }

  const weeks: Date[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  const getAppointmentsForDate = (date: Date) => {
    return appointments.filter((apt) => {
      if (!apt.appointment_date) return false;

      try {
        const aptDate = new Date(`${apt.appointment_date}T00:00:00`);
        return isSameDay(aptDate, date);
      } catch (error) {
        console.error("Erro ao processar data do agendamento:", error);
        return false;
      }
    });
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
    }
  };

  const dayNames = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

  const isProfessionalView =
    professionals.length === 1 &&
    professionals[0]?.user_type === "professional";

  return (
    <Card className="shadow-lg">
      <CardHeader className="bg-slate-50 border-b">
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Visualização Mensal
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="grid grid-cols-7 border-b bg-slate-100">
          {dayNames.map((dayName) => (
            <div
              key={dayName}
              className="p-4 text-center font-semibold text-slate-700 border-r last:border-r-0"
            >
              {dayName}
            </div>
          ))}
        </div>

        <div className="grid grid-rows-auto">
          {weeks.map((week, weekIndex) => (
            <div
              key={weekIndex}
              className="grid grid-cols-7 border-b last:border-b-0"
            >
              {week.map((d, dayIndex) => {
                const dayAppointments = getAppointmentsForDate(d);
                const isCurrentMonth = isSameMonth(d, currentDate);
                const isToday = isSameDay(d, new Date());

                return (
                  <div
                    key={dayIndex}
                    className={`min-h-[120px] border-r last:border-r-0 p-2 transition-colors ${
                      !isCurrentMonth ? "bg-slate-50 text-slate-400" : "bg-white"
                    } ${isProfessionalView ? "" : "cursor-pointer hover:bg-blue-50"}`}
                    onClick={() => !isProfessionalView && onNewAppointment(d)}
                  >
                    <div
                      className={`text-sm font-semibold mb-2 ${
                        isToday
                          ? "bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center"
                          : ""
                      }`}
                    >
                      {format(d, "d")}
                    </div>

                    <div className="space-y-1">
                      {dayAppointments.slice(0, 3).map((apt) => (
                        <div
                          key={apt.id}
                          className={`text-xs p-1 rounded hover:shadow-sm transition-all relative group/appointment ${apt.professionalColor ?? ""} text-white truncate`}
                        >
                          <div
                            className={isProfessionalView ? "" : "cursor-pointer"}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!isProfessionalView) onEditAppointment(apt);
                            }}
                          >
                            <div className="font-medium truncate">
                              {apt.appointment_time} - {apt.patientName}
                            </div>
                          </div>

                          <div className="absolute top-0 right-0">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-4 w-4 p-0 text-white opacity-0 group-hover/appointment:opacity-100 hover:bg-white/20 transition-opacity"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <MoreHorizontal className="w-3 h-3" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {(apt.status === "confirmado" ||
                                  apt.status === "em_andamento") && (
                                  <DropdownMenuItem
                                    onClick={(e) =>
                                      handleMenuAction("startAttendance", apt, e)
                                    }
                                    className="cursor-pointer text-blue-600 focus:text-blue-600"
                                  >
                                    <Stethoscope className="w-3 h-3 mr-2" />
                                    {apt.status === "em_andamento"
                                      ? "Continuar"
                                      : "Iniciar"}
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
                                      <Edit className="w-3 h-3 mr-2" />
                                      Editar
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={(e) =>
                                        handleMenuAction("reschedule", apt, e)
                                      }
                                      className="cursor-pointer"
                                    >
                                      <Calendar className="w-3 h-3 mr-2" />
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
                                  <MessageCircle className="w-3 h-3 mr-2" />
                                  Lembrete
                                </DropdownMenuItem>
                                {!isProfessionalView && (
                                  <DropdownMenuItem
                                    onClick={(e) =>
                                      handleMenuAction("cancel", apt, e)
                                    }
                                    className="cursor-pointer text-red-600 focus:text-red-600"
                                  >
                                    <X className="w-3 h-3 mr-2" />
                                    Cancelar
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      ))}

                      {dayAppointments.length > 3 && (
                        <div className="text-xs text-slate-500 font-medium">
                          +{dayAppointments.length - 3} mais
                        </div>
                      )}

                      {dayAppointments.length === 0 &&
                        isCurrentMonth &&
                        !isProfessionalView && (
                          <div className="opacity-0 hover:opacity-100 transition-opacity">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-full text-xs"
                            >
                              <Plus className="w-3 h-3 mr-1" />
                              Adicionar
                            </Button>
                          </div>
                        )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
