import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import LmsApplyLeave from "./LmsApplyLeave";
import { leaveService } from "../../services/lms/leaveService";
import { leaveTypeService } from "../../services/lms/leaveTypeService";

jest.mock("react-router-dom", () => ({
  Link: ({ children, to, ...props }) => <a href={to} {...props}>{children}</a>,
  useNavigate: () => jest.fn(),
}), { virtual: true });

jest.mock("../../services/lms/leaveService", () => ({
  leaveService: {
    getManagerInfo: jest.fn(),
    createLeave: jest.fn(),
  },
}));

jest.mock("../../services/lms/leaveTypeService", () => ({
  leaveTypeService: {
    getCombo: jest.fn(),
  },
}));

jest.mock("../../services/lms/balanceService", () => ({
  balanceService: {
    getBalance: jest.fn(),
    getErrorMessage: jest.fn(() => "Unable to load balance"),
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
  leaveTypeService.getCombo.mockResolvedValue({
    data: { data: [{ id: 7, leave_type_name: "Maternity Leave" }] },
  });
  leaveService.getManagerInfo.mockResolvedValue({ data: { data: { name: "Manager", email: "manager@example.com" } } });
});

const renderForm = () => render(
  <LmsApplyLeave />
);

test("shows maternity event fields and marks its supporting document as required", async () => {
  renderForm();
  await screen.findByLabelText(/leave type/i);
  fireEvent.change(screen.getByLabelText(/leave type/i), { target: { value: "7" } });

  expect(await screen.findByLabelText(/maternity event/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/supporting document/i)).toBeRequired();
  expect(screen.queryByLabelText(/relationship/i)).not.toBeInTheDocument();
});

test("submits a multipart maternity request with event metadata and its document", async () => {
  leaveService.createLeave.mockResolvedValue({ status: 201, data: { message: "Created" } });
  renderForm();
  await screen.findByLabelText(/leave type/i);
  fireEvent.change(screen.getByLabelText(/leave type/i), { target: { value: "7" } });
  fireEvent.change(screen.getByLabelText(/leave title/i), { target: { value: "Maternity Leave" } });
  fireEvent.change(screen.getByLabelText(/start date/i), { target: { value: "2026-12-01" } });
  fireEvent.change(screen.getByLabelText(/end date/i), { target: { value: "2026-12-10" } });
  fireEvent.change(screen.getByLabelText(/reason/i), { target: { value: "Family leave" } });
  fireEvent.change(screen.getByLabelText(/maternity event/i), { target: { value: "MATERNITY_BIRTH" } });
  fireEvent.change(screen.getByLabelText(/expected delivery date/i), { target: { value: "2026-12-15" } });
  fireEvent.change(screen.getByLabelText(/previous children/i), { target: { value: "1" } });
  const certificate = new File(["certificate"], "certificate.pdf", { type: "application/pdf" });
  fireEvent.change(screen.getByLabelText(/supporting document/i), { target: { files: [certificate] } });

  fireEvent.click(screen.getByRole("button", { name: /submit leave request/i }));

  await waitFor(() => expect(leaveService.createLeave).toHaveBeenCalledTimes(1));
  const payload = leaveService.createLeave.mock.calls[0][0];
  expect(payload).toBeInstanceOf(FormData);
  expect(payload.get("leaveType")).toBe("7");
  expect(payload.get("eventType")).toBe("MATERNITY_BIRTH");
  expect(payload.get("expectedDeliveryDate")).toBe("2026-12-15");
  expect(payload.get("previousChildren")).toBe("1");
  expect(payload.get("supportingDocument").name).toBe("certificate.pdf");
});
