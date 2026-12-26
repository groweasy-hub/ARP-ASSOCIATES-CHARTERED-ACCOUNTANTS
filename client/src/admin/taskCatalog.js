/*
 * The services the firm provides, and the rules for assigning tasks.
 * Shared by Client Management (assign from a client's page) and the Tasks page
 * ("Add task"), so both offer exactly the same choices.
 */

export const COMPLIANCE_SERVICES = [
  { label: "GST Return" },
  { label: "GST Reconciliation" },
  { label: "TDS Return - Q2" },
  { label: "ITR Filing" },
  { label: "PF & ESI Return" },
  { label: "PT Return" },
  { label: "ROC Annual Filing" },
  { label: "MCA Filing", companyOnly: true },
];

/* "GST Return" has these sub-services. The first is the regular monthly/quarterly
   return, kept as "GST Return" so existing tasks still match. */
export const GST_RETURN_TYPES = [
  { label: "GST Return", title: "Regular Return", hint: "Monthly / quarterly" },
  { label: "GSTR-9 Filing", title: "GSTR-9 Filing", hint: "Annual return" },
  { label: "GSTR-9C Filing", title: "GSTR-9C Filing", hint: "Reconciliation statement" },
];

export const NOTICE_SERVICES = [
  { label: "GST Notice" },
  { label: "Income Tax Notice" },
  { label: "TDS Notice" },
  { label: "PF Notices" },
  { label: "ESI Notices" },
  { label: "PT Notices" },
  { label: "Other Notice" },
];

// Sub-services offered for a service (empty when the service has none).
export const subServicesFor = (service) => (service === "GST Return" ? GST_RETURN_TYPES : []);

export const isCompanyClient = (client) => client?.clientType === "Company";

export const complianceServicesFor = (client) =>
  COMPLIANCE_SERVICES.filter((item) => !item.companyOnly || isCompanyClient(client));

export const REPEAT_OPTIONS = [
  { value: "NONE", label: "Just this month" },
  { value: "MONTHLY", label: "Repeat every month" },
  { value: "QUARTERLY", label: "Quarterly repeat" },
  { value: "YEARLY", label: "Yearly repeat" },
];

export const WORK_STATUSES = ["Pending", "In Progress", "Waiting for Client", "Completed"];
export const WORK_PREFERENCES = ["Low", "Medium", "High", "Urgent"];

export const ROLE_LEVELS = {
  INTERN: 0,
  ARTICLE_ASSISTANT: 0,
  PAID_ASSISTANT: 0,
  EMPLOYEE: 0,
  ACCOUNTS_AND_AUDIT_EXECUTIVE: 1,
  ACCOUNTANT: 1,
  SENIOR_ACCOUNTANT: 2,
  MANAGER: 2,
  ADMIN: 3,
  SUPER_ADMIN: 4,
};

// Same rule as the server: active staff only, never the Super Admin, and only people
// below you (an Admin may also assign to themselves).
export const canAssignTaskTo = (actor, target) => {
  if (!actor || !target) return false;
  if (target.status !== "Active") return false;
  if (String(actor.id) === String(target.id)) return actor.role === "ADMIN";
  if (target.role === "SUPER_ADMIN") return false;
  if (actor.role === "SUPER_ADMIN") return true;
  if (actor.role === "ADMIN") return ROLE_LEVELS[actor.role] > ROLE_LEVELS[target.role];
  return false;
};

// Today as a date-input value (local calendar day): tasks cannot be given an earlier due date.
export const todayInputValue = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// A regular "GST Return" (monthly / quarterly) is filed as one of these forms.
export const GST_RETURN_FORMS = ["GSTR-1", "GSTR-3B"];
export const needsReturnForm = (service) => service === "GST Return";

// How a task is named on screen: "GST Return · GSTR-1", or just the service.
export const taskTitle = (task) =>
  task?.returnForm ? `${task.service} · ${task.returnForm}` : task?.service || "Task";
