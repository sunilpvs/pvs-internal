import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import LmsApprovalInbox from "./LmsApprovalInbox";
import { leaveService } from "../../services/lms/leaveService";

jest.mock("react-router-dom", () => ({
  Link: ({ children, to, ...props }) => <a href={to} {...props}>{children}</a>,
}), { virtual: true });

jest.mock("../../services/lms/leaveService", () => ({
  leaveService: {
    getPendingApprovals: jest.fn(),
    getApprovedLeaves: jest.fn(),
    getRejectedLeaves: jest.fn(),
    getCancellationRequests: jest.fn(),
    approveLeave: jest.fn(),
    rejectLeave: jest.fn(),
    approveCancellation: jest.fn(),
    rejectCancellation: jest.fn(),
    getErrorMessage: jest.fn(() => "Unable to process"),
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
  leaveService.getPendingApprovals.mockResolvedValue({
    data: { data: [{
      id: 12,
      employee_first_name: "Taylor",
      employee_last_name: "Employee",
      balance_exception_required: true,
      supporting_document_url: "/private/document.pdf",
    }] },
  });
  leaveService.getApprovedLeaves.mockResolvedValue({ data: { data: [] } });
  leaveService.getRejectedLeaves.mockResolvedValue({ data: { data: [] } });
  leaveService.getCancellationRequests.mockResolvedValue({ data: { data: [] } });
});

test("requires a manager comment to approve a balance exception", async () => {
  render(<LmsApprovalInbox />);
  expect(await screen.findByText("Taylor Employee")).toBeInTheDocument();
  const approveButton = await screen.findByRole("button", { name: "Approve" });
  expect(screen.queryByRole("button", { name: /download supporting document/i })).not.toBeInTheDocument();
  fireEvent.click(approveButton);
  expect(leaveService.approveLeave).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText(/manager comments/i), { target: { value: "Reviewed the exception" } });
  fireEvent.click(approveButton);

  await waitFor(() => expect(leaveService.approveLeave).toHaveBeenCalledWith(12, "Reviewed the exception"));
});

test("manager can approve a pending cancellation and refresh the queues", async () => {
  leaveService.getPendingApprovals.mockResolvedValue({ data: { data: [] } });
  leaveService.getCancellationRequests.mockResolvedValue({
    data: { data: [
      {
        cancellation_request_id: 81,
        cancellation_reference: "LC-00000081",
        leave_request_id: 123,
        leave_reference: "LR-00000123",
        leave_title: "Annual Leave",
        reason: "Plans changed",
        cancellation_status_code: 16,
        cancellation_status: "Pending",
      },
      {
        cancellation_request_id: 82,
        cancellation_reference: "LC-00000082",
        leave_reference: "LR-00000124",
        employee_fullname: "Bhaskar Teja",
        leave_title: "Sick Leave",
        cancellation_status_code: 18,
        cancellation_status: "Rejected",
        cancellation_manager_comments: "Please contact your manager",
      },
    ] },
  });
  render(<LmsApprovalInbox />);
  fireEvent.click(await screen.findByRole("tab", { name: /cancellation requests/i }));
  expect(screen.getByText("Bhaskar Teja")).toBeInTheDocument();
  fireEvent.change(screen.getByRole("searchbox", { name: /search by leave reference/i }), {
    target: { value: "LR-00000124" },
  });
  expect(screen.queryByRole("button", { name: "Approve cancellation" })).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole("searchbox", { name: /search by leave reference/i }), {
    target: { value: "LR-00000123" },
  });
  fireEvent.click(await screen.findByRole("button", { name: "Approve cancellation" }));

  await waitFor(() => expect(leaveService.approveCancellation).toHaveBeenCalledWith(81, ""));
  fireEvent.change(screen.getByRole("searchbox", { name: /search by leave reference/i }), {
    target: { value: "" },
  });
  expect(screen.getByText(/Manager comments: Please contact your manager/)).toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: "Approve cancellation" })).toHaveLength(1);
  expect(leaveService.getPendingApprovals).toHaveBeenCalledTimes(2);
  expect(leaveService.getCancellationRequests).toHaveBeenCalledTimes(2);
});
