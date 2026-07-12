import apiClient from "../api/apiclient";

export const getAllMedicines = async () => {
  return await apiClient.get("/medicine-master/");
};

export const searchMedicines = async ({ medicine_name, composition }) => {
  return await apiClient.get("/medicine-master/search", {
    params: {
      medicine_name: medicine_name || undefined,
      composition: composition || undefined
    }
  });
};

export const getMedicineById = async (id) => {
  return await apiClient.get(`/medicine-master/${id}`);
};

export const getAlternatives = async (id) => {
  return await apiClient.get(`/medicine-master/${id}/alternatives`);
};