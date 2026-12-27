import { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";

const API_URL = "http://127.0.0.1:8000/api";

function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    password_confirmation: "",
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
      const response = await axios.post(`${API_URL}/register`, formData, {
        headers: {
          Accept: "application/json",
        },
      });

      const token = response.data.data.token;

      localStorage.setItem("auth_token", token);

      window.dispatchEvent(new Event('auth-change'))

      setSuccess("Registration successful!");

      navigate("/cart");
    } catch (error) {
      const errors = error.response?.data?.errors;

      if (errors) {
        setError(Object.values(errors).flat().join(" "));
      } else {
        setError(
          error.response?.data?.message ||
            "Registration failed. Please try again.",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="mb-2 text-center text-3xl font-bold text-violet-700">
          Create Account
        </h1>

        <p className="mb-6 text-center text-gray-500">
          Register to start shopping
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
            <label className="mb-2 block font-medium">Full Name</label>

            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter your name"
              required
              className="w-full rounded-lg border p-3 outline-none focus:border-violet-600"
            />
          </div>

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

          <div className="mb-4">
            <label className="mb-2 block font-medium">Password</label>

            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Minimum 8 characters"
              minLength={8}
              required
              className="w-full rounded-lg border p-3 outline-none focus:border-violet-600"
            />
          </div>

          <div className="mb-6">
            <label className="mb-2 block font-medium">Confirm Password</label>

            <input
              type="password"
              name="password_confirmation"
              value={formData.password_confirmation}
              onChange={handleChange}
              placeholder="Confirm your password"
              minLength={8}
              required
              className="w-full rounded-lg border p-3 outline-none focus:border-violet-600"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-violet-700 p-3 font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
          >
            {loading ? "Creating Account..." : "Register"}
          </button>
        </form>

        <p className="mt-6 text-center text-gray-600">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-violet-700">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
