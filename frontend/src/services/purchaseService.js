import apiClient from "../api/apiclient";

export const createPurchase = async (payload) =>
  apiClient.post("/purchases/", payload);

export const getPurchases = async (params) =>
  apiClient.get("/purchases/", { params });

export const getPurchaseById = async (id) =>
  apiClient.get(`/purchases/${id}`);

export const updatePurchase = async (id, payload) =>
  apiClient.put(`/purchases/${id}`, payload);

export const deletePurchase = async (id) =>
  apiClient.delete(`/purchases/${id}`);

export const confirmPurchase = async (id) =>
  apiClient.post(`/purchases/${id}/confirm`);