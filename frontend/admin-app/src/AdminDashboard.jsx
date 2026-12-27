import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "http://127.0.0.1:8000/api";

function AdminDashboard() {
  const [stats, setStats] = useState({
    total_orders: 0,
    total_products: 0,
    total_customers: 0,
    pending_orders: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const token = localStorage.getItem("auth_token");

      const response = await axios.get(`${API_URL}/admin/dashboard`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      setStats(response.data.data);
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to load dashboard data.",
      );
    } finally {
      setLoading(false);
    }
  };

  const cards = [
    {
      title: "Total Orders",
      value: stats.total_orders,
    },
    {
      title: "Total Products",
      value: stats.total_products,
    },
    {
      title: "Total Customers",
      value: stats.total_customers,
    },
    {
      title: "Pending Orders",
      value: stats.pending_orders,
    },
  ];

  if (loading) {
    return <p className="text-gray-600">Loading dashboard...</p>;
  }

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-800">Dashboard</h1>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.title} className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="text-sm text-gray-500">{card.title}</h2>

            <p className="mt-3 text-3xl font-bold text-gray-800">
              {card.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default AdminDashboard;
