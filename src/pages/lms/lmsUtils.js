export const statusMap = {
  16: "Pending",
  17: "Approved",
  18: "Rejected",
  19: "Cancelled",
};

export const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const safeArray = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.result)) return value.result;
  if (Array.isArray(value?.records)) return value.records;
  return [];
};

export const getStatusLabel = (statusId) => statusMap[statusId] || "Unknown";

export const getStatusClass = (statusId) => {
  const status = Number(statusId);
  if (status === 16) return "pending";
  if (status === 17) return "approved";
  if (status === 18) return "rejected";
  if (status === 19) return "cancelled";
  return "unknown";
};

export const getLeaveTypeCode = (leaveType) => {
  const value = `${leaveType?.code || leaveType?.leave_type_code || leaveType?.leave_type_name || leaveType?.name || ""}`
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  const names = {
    casualleave: "CL",
    sickleave: "SL",
    annualleave: "AL",
    maternityleave: "ML",
    paternityleave: "PL",
    bereavementleave: "BL",
  };
  if (names[value]) return names[value];
  const code = `${leaveType?.code || leaveType?.leave_type_code || ""}`.toUpperCase();
  return ["CL", "SL", "AL", "ML", "PL", "BL"].includes(code) ? code : "";
};

export const isFlagEnabled = (value) => value === true || value === 1 || value === "1" || value === "true";

export const getEmployeeDisplayName = (record) => {
  const employee = record?.employee;
  const employeeObject = employee && typeof employee === "object" ? employee : {};
  const firstName = record?.employee_first_name || record?.employeeFirstName ||
    employeeObject.first_name || employeeObject.firstName;
  const lastName = record?.employee_last_name || record?.employeeLastName ||
    employeeObject.last_name || employeeObject.lastName;
  const combinedName = [firstName, lastName].filter(Boolean).join(" ");
  const name = combinedName ||
    record?.employee_name ||
    record?.employeeName ||
    record?.employee_full_name ||
    record?.employee_fullname ||
    record?.employeeFullName ||
    record?.employeeFullname ||
    record?.employee_display_name ||
    record?.employeeDisplayName ||
    record?.full_name ||
    record?.fullName ||
    record?.name ||
    employeeObject.name ||
    employeeObject.employee_name ||
    (typeof employee === "string" ? employee : "");

  return typeof name === "string" && name.trim() ? name.trim() : "Name unavailable";
};

export const calculateDayCount = (startDate, endDate) => {
  if (!startDate || !endDate) return 0;
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const diff = end.getTime() - start.getTime();
  const totalDays = Math.floor(diff / (1000 * 60 * 60 * 24));
  return totalDays + 1;
};

export const getServerMessage = (error, fallback = "Something went wrong.") => {
  const message = error?.response?.data?.message || error?.response?.data?.error || error?.response?.data?.detail;
  if (message) return message;

  const status = error?.response?.status;
  if (status === 401) return "Your session expired. Please sign in again.";
  if (status === 403) return "You are not allowed to perform this action.";
  if (status === 404) return "This item is unavailable or no longer visible to you.";
  if (status === 409) return "A pending leave request with the same employee and dates already exists.";
  if (status === 500) return "The server hit an unexpected error. Please try again.";

  return fallback;
};
