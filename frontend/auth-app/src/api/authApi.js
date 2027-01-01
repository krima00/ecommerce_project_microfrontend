import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

// Login API
export const loginUser = async (credentials) => {
  const response = await axios.post(`${API_URL}/login`, credentials, {
    headers: {
      Accept: "application/json",
    },
  });

  return response.data;
};

// Register API
export const registerUser = async (userData) => {
  const response = await axios.post(`${API_URL}/register`, userData, {
    headers: {
      Accept: "application/json",
    },
  });

  return response.data;
};
