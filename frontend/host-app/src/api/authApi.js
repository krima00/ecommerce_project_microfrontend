import api from "./axios";

// Logout API
export const logoutUser = async () => {
  const response = await api.post("/logout");

  return response.data;
};
