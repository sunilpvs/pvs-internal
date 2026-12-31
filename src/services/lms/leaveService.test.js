import axiosInstance from "../../utils/axiosInstance";
import { leaveService } from "./leaveService";

jest.mock("../../utils/axiosInstance", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

beforeEach(() => jest.clearAllMocks());

test("creates multipart leave requests without overriding the browser boundary", async () => {
  const formData = new FormData();
  formData.append("leaveTitle", "Maternity Leave");
  formData.append("supportingDocument", new File(["certificate"], "certificate.pdf", { type: "application/pdf" }));
  axiosInstance.post.mockResolvedValue({ status: 201 });

  await leaveService.createLeave(formData);

  expect(axiosInstance.post).toHaveBeenCalledWith("api/lms/leave/create.php", formData);
  expect(formData.get("supportingDocument").name).toBe("certificate.pdf");
});

test("maps approval comments and cancellation fields to the API contract", async () => {
  axiosInstance.get.mockResolvedValue({ data: { data: [] } });
  await leaveService.getLeaveDetails("LR-00000123");
  await leaveService.getCancellationRequests(2, 10);
  await leaveService.approveLeave(44, "Approved after review");
  await leaveService.requestCancellation("LR-00000123", "Plans changed");
  await leaveService.approveCancellation("LC-00000045", "Approved");
  await leaveService.rejectCancellation(82, "Leave remains approved");

  expect(axiosInstance.get).toHaveBeenNthCalledWith(
    1,
    "api/lms/leave/get.php?type=leave-details&id=LR-00000123"
  );
  expect(axiosInstance.get).toHaveBeenNthCalledWith(
    2,
    "api/lms/leave/get.php?type=cancellation-requests&page=2&limit=10"
  );
  expect(axiosInstance.post).toHaveBeenNthCalledWith(1, "api/lms/leave/approve.php", {
    id: 44,
    adminComments: "Approved after review",
  });
  expect(axiosInstance.post).toHaveBeenNthCalledWith(2, "api/lms/leave/cancel-request.php", {
    leave_request_id: "LR-00000123",
    reason: "Plans changed",
  });
  expect(axiosInstance.post).toHaveBeenNthCalledWith(3, "api/lms/leave/cancel-approve.php", {
    cancellation_request_id: "LC-00000045",
    manager_comments: "Approved",
  });
  expect(axiosInstance.post).toHaveBeenNthCalledWith(4, "api/lms/leave/cancel-reject.php", {
    cancellation_request_id: 82,
    manager_comments: "Leave remains approved",
  });
});
