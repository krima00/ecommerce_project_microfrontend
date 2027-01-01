import axios from "axios";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

// Common authorization headers
const getHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
  Accept: "application/json",
});

// Get cart items
export const getCart = async () => {
  const response = await axios.get(`${API_URL}/cart`, {
    headers: getHeaders(),
  });

  return response.data;
};

// Update cart item quantity
export const updateCartItem = async (itemId, quantity) => {
  const response = await axios.put(
    `${API_URL}/cart/items/${itemId}`,
    { quantity },
    { headers: getHeaders() },
  );

  return response.data;
};

// Remove cart item
export const removeCartItem = async (itemId) => {
  const response = await axios.delete(
    `${API_URL}/cart/items/${itemId}`,
    { headers: getHeaders() },
  );

  return response.data;
};