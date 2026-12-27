import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

function Navbar() {
  const navigate = useNavigate();

  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("auth_token"),
  );

  useEffect(() => {
    const updateAuth = () => {
      setIsLoggedIn(!!localStorage.getItem("auth_token"));
    };

    window.addEventListener("auth-change", updateAuth);
    window.addEventListener("storage", updateAuth);

    return () => {
      window.removeEventListener("auth-change", updateAuth);
      window.removeEventListener("storage", updateAuth);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await axios.post(
        "http://127.0.0.1:8000/api/logout",
        {},
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
            Accept: "application/json",
          },
        },
      );
    } catch (error) {
      console.error("Logout API error:", error);
    } finally {
      localStorage.removeItem("auth_token");
      window.dispatchEvent(new Event("auth-change"));
      navigate("/login");
    }
  };

  return (
    <nav className="flex items-center justify-between bg-white px-10 py-5 shadow">
      <Link to="/" className="text-2xl font-bold text-violet-700">
        MyStore
      </Link>

      <div className="flex items-center gap-6">
        <Link to="/" className="hover:text-violet-600">
          Home
        </Link>

        <Link to="/products" className="hover:text-violet-600">
          Products
        </Link>

        {isLoggedIn && (
          <>
            <Link to="/cart" className="hover:text-violet-600">
              Cart
            </Link>

            <Link to="/orders" className="hover:text-violet-600">
              My Orders
            </Link>

            <Link to="/payment-history" className="hover:text-violet-600">
              Payment History
            </Link>
          </>
        )}

        {isLoggedIn ? (
          <button
            onClick={handleLogout}
            className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
          >
            Logout
          </button>
        ) : (
          <>
            <Link to="/login" className="hover:text-violet-600">
              Login
            </Link>

            <Link
              to="/register"
              className="rounded-lg bg-violet-600 px-4 py-2 text-white"
            >
              Register
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
