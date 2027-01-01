import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { registerUser } from "./api/authApi";

import { getApiErrorMessage, getValidationErrors } from "./utils/apiError";

function Register() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    password_confirmation: "",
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

    const name = formData.name.trim();
    const email = formData.email.trim();

    if (!name) {
      newErrors.name = t("authErrors.nameRequired", "Name is required.");
    } else if (name.length < 2) {
      newErrors.name = t(
        "authErrors.nameMin",
        "Name must contain at least 2 characters.",
      );
    }

    if (!email) {
      newErrors.email = t("authErrors.emailRequired", "Email is required.");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = t(
        "authErrors.emailInvalid",
        "Please enter a valid email address.",
      );
    }

    if (!formData.password) {
      newErrors.password = t(
        "authErrors.passwordRequired",
        "Password is required.",
      );
    } else if (formData.password.length < 8) {
      newErrors.password = t(
        "authErrors.passwordMin",
        "Password must contain at least 8 characters.",
      );
    }

    if (!formData.password_confirmation) {
      newErrors.password_confirmation = t(
        "authErrors.confirmPasswordRequired",
        "Please confirm your password.",
      );
    } else if (formData.password !== formData.password_confirmation) {
      newErrors.password_confirmation = t(
        "authErrors.passwordMismatch",
        "Passwords do not match.",
      );
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // Submit registration form
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");
    setSuccess("");

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const response = await registerUser({
        ...formData,
        name: formData.name.trim(),
        email: formData.email.trim(),
      });

      const token = response?.data?.token;

      if (!token) {
        throw new Error("Registration response does not contain a token.");
      }

      // Save authentication token
      localStorage.setItem("auth_token", token);

      window.dispatchEvent(new Event("auth-change"));

      setSuccess(t("authMessages.registerSuccess"));

      // Redirect to cart
      navigate("/cart");
    } catch (err) {
      // Get Laravel validation errors
      const serverErrors = getValidationErrors(err);

      const formattedErrors = {};

      Object.keys(serverErrors).forEach((field) => {
        formattedErrors[field] = serverErrors[field]?.[0] || "";
      });

      setErrors(formattedErrors);

      // Display general error if there are no field errors
      if (Object.keys(serverErrors).length === 0) {
        setError(getApiErrorMessage(err, t("authErrors.registerFailed")));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="mb-2 text-center text-3xl font-bold text-violet-700">
          {t("authPage.createAccount")}
        </h1>

        <p className="mb-6 text-center text-gray-500">
          {t("authPage.registerDescription")}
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
          {/* Name */}
          <div className="mb-4">
            <label className="mb-2 block font-medium">
              {t("authPage.fullName")}
            </label>

            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder={t("authPage.namePlaceholder")}
              className={`w-full rounded-lg border p-3 outline-none focus:border-violet-600 ${
                errors.name ? "border-red-500" : ""
              }`}
            />

            {errors.name && (
              <p className="mt-1 text-sm text-red-600">{errors.name}</p>
            )}
          </div>

          {/* Email */}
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

          {/* Password */}
          <div className="mb-4">
            <label className="mb-2 block font-medium">
              {t("authPage.password")}
            </label>

            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder={t("authPage.passwordMinimum")}
              className={`w-full rounded-lg border p-3 outline-none focus:border-violet-600 ${
                errors.password ? "border-red-500" : ""
              }`}
            />

            {errors.password && (
              <p className="mt-1 text-sm text-red-600">{errors.password}</p>
            )}
          </div>

          {/* Confirm Password */}
          <div className="mb-6">
            <label className="mb-2 block font-medium">
              {t("authPage.confirmPassword")}
            </label>

            <input
              type="password"
              name="password_confirmation"
              value={formData.password_confirmation}
              onChange={handleChange}
              placeholder={t("authPage.confirmPasswordPlaceholder")}
              className={`w-full rounded-lg border p-3 outline-none focus:border-violet-600 ${
                errors.password_confirmation ? "border-red-500" : ""
              }`}
            />

            {errors.password_confirmation && (
              <p className="mt-1 text-sm text-red-600">
                {errors.password_confirmation}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-violet-700 p-3 font-semibold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? t("authPage.creatingAccount") : t("authPage.register")}
          </button>
        </form>

        <p className="mt-6 text-center text-gray-600">
          {t("authPage.haveAccount")}{" "}
          <Link to="/login" className="font-semibold text-violet-700">
            {t("authPage.login")}
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
