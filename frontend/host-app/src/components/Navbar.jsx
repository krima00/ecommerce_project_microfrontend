import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { logoutUser } from "../api/authApi";
import useAuth from "../hooks/useAuth";

const languages = [
  { code: "en", name: "English" },
  { code: "hi", name: "हिन्दी" },
  { code: "gu", name: "ગુજરાતી" },
  { code: "mr", name: "मराठी" },
];

function Navbar() {
  const navigate = useNavigate();

  const { t, i18n } = useTranslation();

  // Authentication status
  const { isLoggedIn } = useAuth();

  // Website language
  const [language, setLanguage] = useState(
    localStorage.getItem("website_language") || "en",
  );

  // Change website language
  const handleLanguageChange = async (event) => {
    const selectedLanguage = event.target.value;

    await i18n.changeLanguage(selectedLanguage);

    setLanguage(selectedLanguage);

    localStorage.setItem("website_language", selectedLanguage);

    window.dispatchEvent(
      new CustomEvent("language-change", {
        detail: { language: selectedLanguage },
      }),
    );
  };

  // Logout

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch (error) {
      console.error("Logout API error:", error);
    } finally {
      localStorage.removeItem("auth_token");
      localStorage.removeItem("auth_user");

      window.dispatchEvent(new Event("auth-change"));

      navigate("/login");
    }
  };

  return (
    <nav className="flex flex-wrap items-center justify-between gap-4 bg-white px-6 py-4 shadow sm:px-10">
      {/* Website Logo */}
      <Link to="/" className="text-2xl font-bold text-violet-700">
        MyStore
      </Link>

      <div className="flex flex-wrap items-center gap-4 sm:gap-6">
        {/* Navigation Links */}
        <Link to="/" className="hover:text-violet-600">
          {t("home")}
        </Link>

        <Link to="/products" className="hover:text-violet-600">
          {t("products")}
        </Link>

        {isLoggedIn && (
          <>
            <Link to="/cart" className="hover:text-violet-600">
              {t("cart")}
            </Link>

            <Link to="/orders" className="hover:text-violet-600">
              {t("orders")}
            </Link>

            <Link to="/returns" className="hover:text-violet-600">
              {t("returns")}
            </Link>

            <Link to="/payment-history" className="hover:text-violet-600">
              {t("payments")}
            </Link>
          </>
        )}

        {/* Guest Links */}
        {!isLoggedIn && (
          <>
            <Link to="/login" className="hover:text-violet-600">
              {t("login")}
            </Link>

            <Link
              to="/register"
              className="rounded-lg bg-violet-600 px-4 py-2 text-white hover:bg-violet-700"
            >
              {t("register")}
            </Link>
          </>
        )}

        {/* Language Dropdown */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-600">
            {t("language")}:
          </span>

          <select
            value={language}
            onChange={handleLanguageChange}
            aria-label="Select website language"
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
          >
            {languages.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        {/* Logout */}
        {isLoggedIn && (
          <button
            onClick={handleLogout}
            className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
          >
            {t("logout")}
          </button>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
