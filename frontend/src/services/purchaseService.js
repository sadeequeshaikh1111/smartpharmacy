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

/**
 * Suggest medicines from all available sources for the purchase autosuggest.
 * Currently backed by Medicine Master.
 * Future: Inventory (purchased/stocked items) will be preferred.
 *
 * Calling this purchase-scoped endpoint (instead of /medicine-master/suggest
 * directly) means the frontend never needs to change when the backend source
 * swaps from Medicine Master to Inventory.
 */
export const suggestPurchaseMedicines = async (q) =>
  apiClient.get("/purchases/suggest-medicines", { params: { q } });

/**
 * Dummy placeholder for future Inventory-based suggestions.
 * Currently returns an empty list.
 */
export const suggestFromInventory = async (q) =>
  apiClient.get("/purchases/suggest-from-inventory", { params: { q } });