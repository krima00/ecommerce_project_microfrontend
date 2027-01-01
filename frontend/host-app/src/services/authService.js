export const getAuthToken = () => {
  return localStorage.getItem("auth_token");
};

export const isAuthenticated = () => {
  return !!getAuthToken();
};

export const listenToAuthChanges = (callback) => {
  window.addEventListener("auth-change", callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener("auth-change", callback);
    window.removeEventListener("storage", callback);
  };
};
