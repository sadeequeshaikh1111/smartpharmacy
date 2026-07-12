import apiClient from "../api/apiclient";

export const login = async (email, password) => {
  return await apiClient.post("/auth/login", { email, password });
};