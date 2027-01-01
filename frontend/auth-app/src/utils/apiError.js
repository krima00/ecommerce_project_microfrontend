// Get general API error message
export const getApiErrorMessage = (
  error,
  fallback = "Something went wrong.",
) => {
  return (
    error.response?.data?.message ||
    error.message ||
    fallback
  );
};

// Get Laravel validation errors
export const getValidationErrors = (error) => {
  return error.response?.data?.errors || {};
};