import axiosInstance from "../../utils/axiosInstance";

const normalizeList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.result)) return payload.result;
  return [];
};

export const leavePolicyService = {
  async getAll() {
    const response = await axiosInstance.get("api/lms/leave-policy/get.php");
    return response;
  },

  async getByYear(year) {
    const response = await axiosInstance.get(`api/lms/leave-policy/get.php?year=${year}`);
    return response;
  },

  async getById(id) {
    const response = await axiosInstance.get(`api/lms/leave-policy/get.php?id=${id}`);
    return response;
  },

  async create(payload) {
    const response = await axiosInstance.post("api/lms/leave-policy/create.php", payload);
    return response;
  },

  async update(id, payload) {
    const response = await axiosInstance.put(`api/lms/leave-policy/update.php?id=${id}`, payload);
    return response;
  },

  async remove(id) {
    const response = await axiosInstance.delete(`api/lms/leave-policy/delete.php?id=${id}`);
    return response;
  },

  normalizeList,
};

export default leavePolicyService;
