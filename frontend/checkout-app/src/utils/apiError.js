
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
  const backendErrors = error.response?.data?.errors || {};
  const formattedErrors = {};

  Object.entries(backendErrors).forEach(([field, messages]) => {
    formattedErrors[field] = Array.isArray(messages)
      ? messages[0]
      : messages;
  });

  return formattedErrors;
};
