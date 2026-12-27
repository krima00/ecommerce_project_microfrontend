import { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";

const API_URL = "http://127.0.0.1:8000/api";

function Login() {
  const navigate = useNavigate();

  // Check whether Login is running inside Admin App
  const isAdminApp = window.location.port === "5005";

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await axios.post(`${API_URL}/login`, formData, {
        headers: {
          Accept: "application/json",
        },
      });

      const token = response.data.data.token;
      const user = response.data.data.user;

      // Admin App: allow only admin users
      if (isAdminApp && !user.is_admin) {
        setError("Access denied. Admin account required.");
        return;
      }

      // Save authentication details
      localStorage.setItem("auth_token", token);
      localStorage.setItem("auth_user", JSON.stringify(user));

      window.dispatchEvent(new Event("auth-change"));

      setSuccess("Login successful!");

      // Redirect based on application
      if (isAdminApp) {
        navigate("/");
      } else {
        navigate("/cart");
      }
    } catch (error) {
      setError(
        error.response?.data?.message || "Login failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="mb-2 text-center text-3xl font-bold text-violet-700">
          Welcome Back
        </h1>

        <p className="mb-6 text-center text-gray-500">
          {isAdminApp ? "Login to Admin Panel" : "Login to your account"}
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

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="mb-2 block font-medium">Email Address</label>

            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter your email"
              required
              className="w-full rounded-lg border p-3 outline-none focus:border-violet-600"
            />
          </div>

          <div className="mb-6">
            <label className="mb-2 block font-medium">Password</label>

            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Enter your password"
              required
              className="w-full rounded-lg border p-3 outline-none focus:border-violet-600"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-violet-700 p-3 font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        {!isAdminApp && (
          <p className="mt-6 text-center text-gray-600">
            Don't have an account?{" "}
            <Link to="/register" className="font-semibold text-violet-700">
              Register
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}

export default Login;
