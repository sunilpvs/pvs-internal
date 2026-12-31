import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import LmsMyRequests from "./LmsMyRequests";
import { leaveService } from "../../services/lms/leaveService";

jest.mock("react-router-dom", () => ({
  Link: ({ children, to, ...props }) => <a href={to} {...props}>{children}</a>,
}), { virtual: true });

jest.mock("../../services/lms/leaveService", () => ({
  leaveService: {
    getMyLeaves: jest.fn(),
    getMyCancellationRequests: jest.fn(),
    requestCancellation: jest.fn(),
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
  leaveService.getMyLeaves.mockResolvedValue({
    data: { data: [{
      id: 123,
      leave_reference: "LR-00000123",
      leave_title: "Annual Leave",
      status: 19,
      is_active: 0,
      cancellation_status: null,
      cancellation_status_code: null,
      supporting_document_url: "/private/document.pdf",
    }] },
  });
  leaveService.getMyCancellationRequests.mockResolvedValue({ data: { data: [] } });
});

test("does not derive a cancellation decision from a cancelled leave status", async () => {
  render(<LmsMyRequests />);
  const row = await screen.findByRole("row", { name: /LR-00000123/ });

  expect(row).toHaveTextContent("Cancelled");
  expect(row).not.toHaveTextContent("Cancellation pending");
});

test("shows cancellation decision and parent leave status independently in history", async () => {
  leaveService.getMyCancellationRequests.mockResolvedValue({
    data: { data: [{
      cancellation_request_id: 45,
      cancellation_reference: "LC-00000045",
      leave_request_id: 123,
      leave_reference: "LR-00000123",
      leave_title: "Annual Leave",
      status: 18,
      cancellation_status_code: 18,
      cancellation_status: "Rejected",
      leave_status_code: 17,
      leave_status_name: "Approved",
      reason: "Plans changed",
      manager_comments: "Please contact your manager",
    }] },
  });
  render(<LmsMyRequests />);
  fireEvent.click(screen.getByRole("button", { name: "Cancellation requests" }));

  const row = await screen.findByRole("row", { name: /LC-00000045/ });
  expect(row).toHaveTextContent("Rejected");
  expect(row).toHaveTextContent("Approved");
  expect(row).toHaveTextContent("Please contact your manager");
});

test("filters the loaded leave list by leave reference", async () => {
  render(<LmsMyRequests />);
  await screen.findByRole("row", { name: /LR-00000123/ });
  fireEvent.change(screen.getByRole("searchbox", { name: /search by leave reference/i }), {
    target: { value: "LR-00000123" },
  });
  expect(screen.getByRole("row", { name: /LR-00000123/ })).toBeInTheDocument();

  fireEvent.change(screen.getByRole("searchbox", { name: /search by leave reference/i }), {
    target: { value: "LR-99999999" },
  });
  expect(screen.getByText("No requests match that reference.")).toBeInTheDocument();
});

test("opens a cancellation modal, submits the reason, and omits direct document downloads", async () => {
  const activeLeave = {
    id: 123,
    leave_reference: "LR-00000123",
    leave_title: "Annual Leave",
    status: 17,
    is_active: 1,
    supporting_document_url: "/private/document.pdf",
  };
  leaveService.getMyLeaves.mockResolvedValue({ data: { data: [activeLeave] } });
  leaveService.requestCancellation.mockResolvedValue({
    data: {
      message: "Cancellation request submitted.",
      data: { cancellation_request_id: 45, cancellation_reference: "LC-00000045" },
    },
  });
  render(<LmsMyRequests />);
  fireEvent.click(await screen.findByRole("button", { name: "Request cancellation" }));

  expect(screen.getByRole("dialog")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /download supporting document/i })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(leaveService.requestCancellation).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "Request cancellation" }));
  fireEvent.change(screen.getByLabelText("Cancellation reason"), {
    target: { value: "Plans changed" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Submit request" }));

  await waitFor(() => {
    expect(leaveService.requestCancellation).toHaveBeenCalledWith(123, "Plans changed");
  });
  expect(await screen.findByText("LC-00000045 — status awaiting refresh")).toBeInTheDocument();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await waitFor(() => {
    expect(leaveService.getMyLeaves).toHaveBeenCalledTimes(2);
    expect(leaveService.getMyCancellationRequests).toHaveBeenCalledTimes(2);
  });
});
