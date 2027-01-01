import { useEffect, useState } from "react";

import { isAuthenticated, listenToAuthChanges } from "../services/authService";

const useAuth = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(isAuthenticated);

  useEffect(() => {
    const updateAuth = () => {
      setIsLoggedIn(isAuthenticated());
    };

    return listenToAuthChanges(updateAuth);
  }, []);

  return { isLoggedIn };
};

export default useAuth;
