import apiClient from "../api/apiclient";

export const getUsers = async () => {
  return await apiClient.get("/users/");
};

export const getUserById = async (id) => {
  return await apiClient.get(`/users/${id}`);
};

export const createUser = async (payload) => {
  return await apiClient.post("/users/", payload);
};



export const updateUser = async (id, payload) => {
  return await apiClient.put(`/users/${id}`, payload);
};

export const resetPassword = async (id, payload) => {
  return await apiClient.patch(
    `/users/${id}/reset-password`,
    payload
  );
};


export const disableUser = async (id) => {
  return apiClient.delete(`/users/${id}`);
};