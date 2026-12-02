/** What an appointment button's Server Action returns: a centered feedback message after the operation. */
export type AppointmentActionState = { error?: string; success?: string } | null;

export type AppointmentAction = (
  previous: AppointmentActionState,
  formData: FormData,
) => Promise<AppointmentActionState>;

/** The actions a list of appointments can offer. Missing ones are simply not shown. */
export type AppointmentHandlers = {
  cancel: AppointmentAction;
  confirm?: AppointmentAction;
  complete?: AppointmentAction;
  noShow?: AppointmentAction;
};
