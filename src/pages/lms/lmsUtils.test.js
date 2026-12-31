import { getEmployeeDisplayName, getLeaveTypeCode, getServerMessage, getStatusClass, getStatusLabel } from "./lmsUtils";

test.each([
  [16, "Pending", "pending"],
  [17, "Approved", "approved"],
  [18, "Rejected", "rejected"],
  [19, "Cancelled", "cancelled"],
])("maps leave status %s to a label and visual class", (code, label, statusClass) => {
  expect(getStatusLabel(code)).toBe(label);
  expect(getStatusClass(code)).toBe(statusClass);
});

test("identifies policy type from the fetched display name without relying on its id", () => {
  expect(getLeaveTypeCode({ id: 912, leave_type_name: "Maternity Leave" })).toBe("ML");
  expect(getLeaveTypeCode({ id: 2, leave_type_code: "PL" })).toBe("PL");
  expect(getLeaveTypeCode({ id: 3, leave_type_name: "Other leave" })).toBe("");
});

test("resolves employee names from supported API field variants", () => {
  expect(getEmployeeDisplayName({ employee_fullname: "Bhaskar Teja" })).toBe("Bhaskar Teja");
  expect(getEmployeeDisplayName({ employee: { first_name: "P", last_name: "Haritha Reddy" } })).toBe("P Haritha Reddy");
});

test("prefers API validation errors and maps HTTP 409 to the duplicate-request message", () => {
  expect(getServerMessage({ response: { status: 422, data: { error: "Document required." } } })).toBe("Document required.");
  expect(getServerMessage({ response: { status: 409, data: {} } })).toMatch(/pending leave request/i);
});
