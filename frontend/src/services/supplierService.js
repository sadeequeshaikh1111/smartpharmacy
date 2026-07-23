import apiClient from "../api/apiclient";

export const getSuppliers = async () => apiClient.get("/suppliers/");
export const getSupplierById = async (id) => apiClient.get(`/suppliers/${id}`);
export const searchSuppliers = async (name) =>
  apiClient.get("/suppliers/search", { params: { name } });
export const createSupplier = async (payload) => apiClient.post("/suppliers/", payload);
export const updateSupplier = async (id, payload) => apiClient.put(`/suppliers/${id}`, payload);
export const disableSupplier = async (id) => apiClient.delete(`/suppliers/${id}`);