import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

// Get all categories
export const getCategories = async () => {
  const response = await axios.get(`${API_URL}/categories`, {
    headers: {
      Accept: "application/json",
    },
  });

  return response.data;
};

// Get products with filters and pagination
export const getProducts = async (params) => {
  const response = await axios.get(`${API_URL}/products`, {
    params,
    headers: {
      Accept: "application/json",
    },
  });

  return response.data;
};

// Add product to cart
export const addProductToCart = async (productId, quantity = 1) => {
  const token = localStorage.getItem("auth_token");

  const response = await axios.post(
    `${API_URL}/cart/items`,
    {
      product_id: productId,
      quantity,
    },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    },
  );

  return response.data;
};


// Get single product details
export const getProductById = async (id) => {
  const response = await axios.get(`${API_URL}/products/${id}`, {
    headers: {
      Accept: "application/json",
    },
  });

  return response.data;
};

// Get product reviews with pagination
export const getProductReviews = async (id, page = 1) => {
  const response = await axios.get(
    `${API_URL}/products/${id}/reviews`,
    {
      params: { page },
      headers: {
        Accept: "application/json",
      },
    },
  );

  return response.data;
};