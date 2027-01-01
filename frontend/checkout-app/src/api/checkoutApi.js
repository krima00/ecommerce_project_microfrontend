import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

// Common authorization headers
const getHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
  Accept: "application/json",
});

// Get saved addresses
export const getAddresses = async () => {
  const response = await axios.get(`${API_URL}/addresses`, {
    headers: getHeaders(),
  });

  return response.data;
};

// Get cart items
export const getCheckoutCart = async () => {
  const response = await axios.get(`${API_URL}/cart`, {
    headers: getHeaders(),
  });

  return response.data;
};

// Add a new delivery address
export const addAddress = async (addressData) => {
  const response = await axios.post(`${API_URL}/addresses`, addressData, {
    headers: getHeaders(),
  });

  return response.data;
};

// Place order
export const placeOrder = async (addressId) => {
  const response = await axios.post(
    `${API_URL}/orders`,
    { address_id: addressId },
    { headers: getHeaders() },
  );

  return response.data;
};


// Get all customer orders
export const getOrders = async () => {
  const response = await axios.get(`${API_URL}/orders`, {
    headers: getHeaders(),
  });

  return response.data;
};


// Get single order details
export const getOrderById = async (id) => {
  const response = await axios.get(`${API_URL}/orders/${id}`, {
    headers: getHeaders(),
  });

  return response.data;
};

// Get reviews submitted for an order
export const getOrderReviews = async (id) => {
  const response = await axios.get(`${API_URL}/orders/${id}/reviews`, {
    headers: getHeaders(),
  });

  return response.data;
};

// Submit a new product review
export const createProductReview = async (reviewData) => {
  const response = await axios.post(
    `${API_URL}/product-reviews`,
    reviewData,
    { headers: getHeaders() },
  );

  return response.data;
};

// Update an existing product review
export const updateProductReview = async (reviewId, reviewData) => {
  const response = await axios.put(
    `${API_URL}/product-reviews/${reviewId}`,
    reviewData,
    { headers: getHeaders() },
  );

  return response.data;
};

// Cancel an order
export const cancelOrder = async (id) => {
  const response = await axios.post(
    `${API_URL}/orders/${id}/cancel`,
    {},
    { headers: getHeaders() },
  );

  return response.data;
};


// Get customer payment history (orders)
export const getPaymentHistory = async () => {
  const response = await axios.get(`${API_URL}/orders`, {
    headers: getHeaders(),
  });

  return response.data;
};

// Download order receipt PDF
export const getOrderReceipt = async (orderId) => {
  return await axios.get(`${API_URL}/orders/${orderId}/receipt`, {
    headers: getHeaders(),
    responseType: "blob",
  });
};


// Get customer return requests
export const getReturnRequests = async () => {
  const response = await axios.get(`${API_URL}/return-requests`, {
    headers: getHeaders(),
  });

  return response.data;
};

// Cancel a return request
export const cancelReturnRequest = async (id) => {
  const response = await axios.post(
    `${API_URL}/return-requests/${id}/cancel`,
    {},
    { headers: getHeaders() },
  );

  return response.data;
};