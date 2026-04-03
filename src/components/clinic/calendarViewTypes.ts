import type { ListViewAppointment } from "./ListView";

export type CalendarGridAppointment = ListViewAppointment;

export type CalendarProfessionalRef = {
  id?: string;
  full_name?: string;
  user_type?: string;
  clinic_ids?: string[];
};
