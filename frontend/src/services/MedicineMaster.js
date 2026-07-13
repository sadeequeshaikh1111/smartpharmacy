import apiClient from "../api/apiclient";

export const getAllMedicines = async (page = 1, pageSize = 50) => {
  return await apiClient.get("/medicine-master/", {
    params: { page, page_size: pageSize }
  });
};

export const searchMedicines = async ({ medicine_name, composition, page = 1, pageSize = 50 }) => {
  return await apiClient.get("/medicine-master/search", {
    params: {
      medicine_name: medicine_name || undefined,
      composition: composition || undefined,
      page,
      page_size: pageSize
    }
  });
};

export const suggestMedicines = async (q) => {
  return await apiClient.get("/medicine-master/suggest", {
    params: { q }
  });
};

export const getMedicineById = async (id) => {
  return await apiClient.get(`/medicine-master/${id}`);
};

export const getAlternatives = async (id) => {
  return await apiClient.get(`/medicine-master/${id}/alternatives`);
};