import axiosInstance from "../../utils/axiosInstance";

const getErrorMessage = (error, fallback = "Unable to load leave balance.") => {
  const serverMessage =
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.response?.data?.detail ||
    error?.response?.data?.title;

  if (serverMessage) return serverMessage;

  const status = error?.response?.status;
  if (status === 401) return "Your session has expired. Please sign in again.";
  if (status === 403) return "You are not allowed to view this balance.";
  if (status === 404) return "No balance information is available for this year.";
  if (status === 500) return "A server error occurred while loading your balance.";

  return fallback;
};

export const balanceService = {
  async getBalance(year = new Date().getFullYear()) {
    const response = await axiosInstance.get(`api/lms/balance/get.php?year=${year}`);
    return response;
  },

  async getLegacyOwnBalance() {
    const response = await axiosInstance.get("api/lms/leave/get.php?type=leave-balance");
    return response;
  },

  getErrorMessage,
};

export default balanceService;
