import { useState } from "react";
import { loginUser } from "./api/authApi";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { getApiErrorMessage, getValidationErrors } from "./utils/apiError";

function Login({ isAdmin = false }) {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));

    setError("");
  };

  // Validate form
  const validateForm = () => {
    const newErrors = {};

    const email = formData.email.trim();

    if (!email) {
      newErrors.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (!formData.password) {
      newErrors.password = "Password is required.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // Submit login form
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setErrors({});

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const response = await loginUser({
        email: formData.email.trim(),
        password: formData.password,
      });

      const token = response.data?.data?.token;
      const user = response.data?.data?.user;

      if (!token || !user) {
        throw new Error("Invalid login response.");
      }

      // Allow only admin users in Admin App
      if (isAdmin && !user.is_admin) {
        setError("You are not authorized to access the admin panel.");
        return;
      }

      // Save authentication details
      localStorage.setItem("auth_token", token);
      localStorage.setItem("auth_user", JSON.stringify(user));

      window.dispatchEvent(new Event("auth-change"));

      setSuccess(t("authMessages.loginSuccess"));

      // Redirect based on application
      if (isAdmin) {
        navigate("/");
      } else {
        navigate("/cart");
      }
    } catch (err) {
      // Get general API error message
      setError(getApiErrorMessage(err, t("authErrors.loginFailed")));

      // Get Laravel validation errors
      const validationErrors = getValidationErrors(err);

      setErrors({
        email: validationErrors.email?.[0] || "",
        password: validationErrors.password?.[0] || "",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="mb-2 text-center text-3xl font-bold text-violet-700">
          {t("authPage.welcomeBack")}
        </h1>

        <p className="mb-6 text-center text-gray-500">
          {isAdmin ? "Admin Login" : t("authPage.accountLogin")}
        </p>

        {error && (
          <p className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {success && (
          <p className="mb-4 rounded-lg bg-green-100 p-3 text-sm text-green-600">
            {success}
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-4">
            <label className="mb-2 block font-medium">
              {t("authPage.email")}
            </label>

            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder={t("authPage.emailPlaceholder")}
              className={`w-full rounded-lg border p-3 outline-none focus:border-violet-600 ${
                errors.email ? "border-red-500" : ""
              }`}
            />

            {errors.email && (
              <p className="mt-1 text-sm text-red-600">{errors.email}</p>
            )}
          </div>

          <div className="mb-6">
            <label className="mb-2 block font-medium">
              {t("authPage.password")}
            </label>

            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder={t("authPage.passwordPlaceholder")}
              className={`w-full rounded-lg border p-3 outline-none focus:border-violet-600 ${
                errors.password ? "border-red-500" : ""
              }`}
            />

            {errors.password && (
              <p className="mt-1 text-sm text-red-600">{errors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-violet-700 p-3 font-semibold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? t("authPage.loggingIn") : t("authPage.login")}
          </button>
        </form>

        {!isAdmin && (
          <p className="mt-6 text-center text-gray-600">
            {t("authPage.noAccount")}{" "}
            <Link to="/register" className="font-semibold text-violet-700">
              {t("authPage.register")}
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}

export default Login;
