import axiosInstance from "../../utils/axiosInstance";

const normalizeList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.result)) return payload.result;
  if (Array.isArray(payload?.records)) return payload.records;
  return [];
};

const getErrorMessage = (error, fallback = "Unable to process your request.") => {
  const serverMessage =
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.response?.data?.detail ||
    error?.response?.data?.title;

  if (serverMessage) return serverMessage;

  const status = error?.response?.status;
  if (status === 401) return "Your session has expired. Please sign in again.";
  if (status === 403) return "You are not allowed to access this leave request.";
  if (status === 404) return "This request is unavailable or no longer visible to you.";
  if (status === 409) return "A duplicate or conflicting leave request already exists.";
  if (status === 500) return "A server error occurred. Please try again later.";

  return fallback;
};

export const leaveService = {
  async getMyLeaves(page = 1, limit = 10) {
    const response = await axiosInstance.get(`api/lms/leave/get.php?type=my-leaves&page=${page}&limit=${limit}`);
    return response;
  },

  async getMyPendingLeaves(page = 1, limit = 10) {
    const response = await axiosInstance.get(`api/lms/leave/get.php?type=my-pending-leaves&page=${page}&limit=${limit}`);
    return response;
  },

  async getMyApprovedLeaves(page = 1, limit = 10) {
    const response = await axiosInstance.get(`api/lms/leave/get.php?type=my-approved-leaves&page=${page}&limit=${limit}`);
    return response;
  },

  async getMyRejectedLeaves(page = 1, limit = 10) {
    const response = await axiosInstance.get(`api/lms/leave/get.php?type=my-rejected-leaves&page=${page}&limit=${limit}`);
    return response;
  },

  async getMyActiveLeaves(page = 1, limit = 10) {
    const response = await axiosInstance.get(`api/lms/leave/get.php?type=my-active-leaves&page=${page}&limit=${limit}`);
    return response;
  },

  async getMyCancelledLeaves(page = 1, limit = 10) {
    const response = await axiosInstance.get(`api/lms/leave/get.php?type=my-cancelled-leaves&page=${page}&limit=${limit}`);
    return response;
  },

  async getMyCancellationRequests(page = 1, limit = 10) {
    const response = await axiosInstance.get(`api/lms/leave/get.php?type=my-cancellation-requests&page=${page}&limit=${limit}`);
    return response;
  },

  async getManagerInfo() {
    const response = await axiosInstance.get("api/lms/leave/get.php?type=manager-info");
    return response;
  },

  async getPendingApprovals(page = 1, limit = 10) {
    const response = await axiosInstance.get(`api/lms/leave/get.php?type=pending-approvals&page=${page}&limit=${limit}`);
    return response;
  },

  async getApprovedLeaves(page = 1, limit = 10) {
    const response = await axiosInstance.get(`api/lms/leave/get.php?type=approved-leaves&page=${page}&limit=${limit}`);
    return response;
  },

  async getRejectedLeaves(page = 1, limit = 10) {
    const response = await axiosInstance.get(`api/lms/leave/get.php?type=rejected-leaves&page=${page}&limit=${limit}`);
    return response;
  },

  async getPendingCancellationRequests(page = 1, limit = 10) {
    const response = await axiosInstance.get(`api/lms/leave/get.php?type=pending-cancellation-requests&page=${page}&limit=${limit}`);
    return response;
  },

  async getCancellationRequests(page = 1, limit = 10) {
    const response = await axiosInstance.get(`api/lms/leave/get.php?type=cancellation-requests&page=${page}&limit=${limit}`);
    return response;
  },

  async getLeaveDetails(id) {
    const response = await axiosInstance.get(`api/lms/leave/get.php?type=leave-details&id=${encodeURIComponent(id)}`);
    return response;
  },

  async downloadSupportingDocument(id) {
    const response = await axiosInstance.get(`api/lms/leave/document.php?id=${encodeURIComponent(id)}`, {
      responseType: "blob",
    });
    return response;
  },

  async createLeave(payload) {
    const body = typeof FormData !== "undefined" && payload instanceof FormData
      ? payload
      : {
          leaveTitle: payload.leaveTitle,
          startDate: payload.startDate,
          endDate: payload.endDate,
          leaveType: payload.leaveType,
          reason: payload.reason,
          ...(payload.relationship ? { relationship: payload.relationship } : {}),
        };
    const response = await axiosInstance.post("api/lms/leave/create.php", body);
    return response;
  },

  async approveLeave(id, adminComments = "") {
    const response = await axiosInstance.post("api/lms/leave/approve.php", {
      id,
      adminComments,
    });
    return response;
  },

  async rejectLeave(id, adminComments = "") {
    const response = await axiosInstance.post("api/lms/leave/reject.php", {
      id,
      adminComments,
    });
    return response;
  },

  async requestCancellation(leaveRequestId, reason) {
    return axiosInstance.post("api/lms/leave/cancel-request.php", {
      leave_request_id: leaveRequestId,
      reason,
    });
  },

  async approveCancellation(cancellationRequestId, managerComments = "") {
    return axiosInstance.post("api/lms/leave/cancel-approve.php", {
      cancellation_request_id: cancellationRequestId,
      manager_comments: managerComments,
    });
  },

  async rejectCancellation(cancellationRequestId, managerComments = "") {
    return axiosInstance.post("api/lms/leave/cancel-reject.php", {
      cancellation_request_id: cancellationRequestId,
      manager_comments: managerComments,
    });
  },

  normalizeList,
  getErrorMessage,
};

export default leaveService;
