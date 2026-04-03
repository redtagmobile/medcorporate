import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format, isSameDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Plus, Clock } from "lucide-react";
import type {
  CalendarGridAppointment,
  CalendarProfessionalRef,
} from "./calendarViewTypes";

export type CalendarViewProps = {
  weekDays: Date[];
  appointments: CalendarGridAppointment[];
  professionals: CalendarProfessionalRef[];
  onEditAppointment: (a: CalendarGridAppointment) => void;
  onNewAppointment: (date: Date, time: string) => void;
};

const buildTimeSlots = (): string[] => {
  const slots: string[] = [];
  for (let hour = 7; hour <= 19; hour++) {
    slots.push(`${hour.toString().padStart(2, "0")}:00`);
    if (hour < 19) {
      slots.push(`${hour.toString().padStart(2, "0")}:30`);
    }
  }
  return slots;
};

export default function CalendarView({
  weekDays,
  appointments,
  professionals: _professionals,
  onEditAppointment,
  onNewAppointment,
}: CalendarViewProps) {
  void _professionals;
  const timeSlots = buildTimeSlots();

  const getAppointmentsForDateAndTime = (date: Date, time: string) => {
    return appointments.filter((apt) => {
      if (!apt.appointment_date || !apt.appointment_time) return false;

      try {
        const aptDate = new Date(`${apt.appointment_date}T00:00:00`);
        const aptTime = apt.appointment_time;

        return isSameDay(aptDate, date) && aptTime === time;
      } catch (error) {
        console.error("Erro ao processar data do agendamento:", error);
        return false;
      }
    });
  };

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

  return (
    <Card className="shadow-lg overflow-hidden">
      <CardContent className="p-0">
        <div className="grid grid-cols-8 border-b bg-slate-50">
          <div className="p-4 border-r bg-slate-100">
            <Clock className="w-5 h-5 text-slate-500 mx-auto" />
          </div>

          {weekDays.map((day, index) => (
            <div key={index} className="p-4 border-r text-center">
              <div className="font-semibold text-slate-900">
                {format(day, "EEE", { locale: ptBR })}
              </div>
              <div
                className={`text-2xl font-bold mt-1 ${
                  isSameDay(day, new Date()) ? "text-blue-600" : "text-slate-700"
                }`}
              >
                {format(day, "dd")}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {format(day, "MMM", { locale: ptBR })}
              </div>
            </div>
          ))}
        </div>

        <div className="max-h-[600px] overflow-y-auto">
          {timeSlots.map((time, timeIndex) => (
            <div
              key={time}
              className={`grid grid-cols-8 border-b min-h-[60px] ${
                timeIndex % 2 === 0 ? "bg-white" : "bg-slate-50/50"
              }`}
            >
              <div className="p-3 border-r text-center bg-slate-100">
                <span className="text-sm font-medium text-slate-600">
                  {time}
                </span>
              </div>

              {weekDays.map((day, dayIndex) => {
                const dayAppointments = getAppointmentsForDateAndTime(day, time);

                return (
                  <div
                    key={dayIndex}
                    className="border-r relative hover:bg-blue-50/50 transition-colors cursor-pointer group min-h-[60px]"
                    onClick={() => onNewAppointment(day, time)}
                  >
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="outline" size="sm" className="h-6 w-6 p-0">
                        <Plus className="w-3 h-3" />
                      </Button>
                    </div>

                    <div className="p-1 space-y-1 relative z-10">
                      {dayAppointments.map((apt) => (
                        <div
                          key={apt.id}
                          className={`p-2 rounded text-xs cursor-pointer hover:shadow-md transition-all ${apt.professionalColor ?? ""} text-white`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditAppointment(apt);
                          }}
                        >
                          <div className="font-semibold truncate">
                            {apt.patientName}
                          </div>
                          <div className="text-xs opacity-90 truncate">
                            {apt.serviceName}
                          </div>
                          <div className="text-xs opacity-75 truncate">
                            {apt.professionalName}
                          </div>
                          <Badge
                            variant="secondary"
                            className={`text-xs mt-1 ${getStatusColor(apt.status)}`}
                          >
                            {apt.status}
                          </Badge>
                        </div>
                      ))}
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
