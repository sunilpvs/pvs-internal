import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import LmsRequestDetails from "./LmsRequestDetails";
import { leaveService } from "../../services/lms/leaveService";

jest.mock("react-router-dom", () => ({
  useParams: () => ({ requestId: "LR-00000123" }),
}), { virtual: true });

jest.mock("../../services/lms/leaveService", () => ({
  leaveService: {
    getLeaveDetails: jest.fn(),
    getErrorMessage: jest.fn(() => "Unable to load request"),
    downloadSupportingDocument: jest.fn(),
  },
}));

let originalCreateObjectURL;
let originalRevokeObjectURL;
let documentTab;

beforeEach(() => {
  originalCreateObjectURL = URL.createObjectURL;
  originalRevokeObjectURL = URL.revokeObjectURL;
  URL.createObjectURL = jest.fn(() => "blob:leave-document");
  URL.revokeObjectURL = jest.fn();
  documentTab = {
    opener: window,
    location: { href: "" },
    addEventListener: jest.fn(),
    close: jest.fn(),
  };
  jest.spyOn(window, "open").mockReturnValue(documentTab);
});

afterEach(() => {
  window.open.mockRestore();
  if (originalCreateObjectURL) URL.createObjectURL = originalCreateObjectURL;
  else delete URL.createObjectURL;
  if (originalRevokeObjectURL) URL.revokeObjectURL = originalRevokeObjectURL;
  else delete URL.revokeObjectURL;
});

test("loads a leave by reference and displays cancellation separately from leave status", async () => {
  leaveService.downloadSupportingDocument.mockResolvedValue({
    data: new Blob(["document"], { type: "application/pdf" }),
  });
  leaveService.getLeaveDetails.mockResolvedValue({
    data: { data: {
      id: 123,
      leave_reference: "LR-00000123",
      leave_title: "Annual Leave",
      status: 19,
      status_name: "Cancelled",
      cancellation_request_id: 45,
      cancellation_reference: "LC-00000045",
      cancellation_status_code: 17,
      cancellation_status: "Approved",
      cancellation_manager_comments: "Approved",
      supporting_document_url: "/private/document.pdf",
    } },
  });
  render(<LmsRequestDetails />);

  expect(await screen.findByText("LR-00000123")).toBeInTheDocument();
  expect(leaveService.getLeaveDetails).toHaveBeenCalledWith("LR-00000123");
  expect(screen.getByText("Leave status")).toBeInTheDocument();
  expect(screen.getByText("Cancellation decision")).toBeInTheDocument();
  expect(screen.getByText("Cancelled")).toBeInTheDocument();
  expect(screen.getAllByText("Approved")).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: "View document" }));

  await waitFor(() => {
    expect(leaveService.downloadSupportingDocument).toHaveBeenCalledWith(123);
    expect(documentTab.location.href).toBe("blob:leave-document");
  });
  expect(window.open).toHaveBeenCalledWith("", "_blank");
  expect(documentTab.opener).toBeNull();
});
