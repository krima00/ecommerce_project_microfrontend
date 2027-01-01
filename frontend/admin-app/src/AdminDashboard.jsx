import { useEffect, useRef, useState } from "react";
import axios from "axios";

const API_URL = "http://127.0.0.1:8000/api";

const defaultStats = {
  total_orders: 0,
  total_products: 0,
  total_customers: 0,
  pending_orders: 0,
};

const defaultSales = {
  total_revenue: 0,
  delivered_orders: 0,
  monthly_revenue: [],
};

function AdminDashboard() {
  const [stats, setStats] = useState(defaultStats);
  const [sales, setSales] = useState(defaultSales);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isMounted = useRef(false);
  const requestController = useRef(null);

  useEffect(() => {
    isMounted.current = true;

    fetchDashboard();

    return () => {
      isMounted.current = false;
      requestController.current?.abort();
    };
  }, []);

  const fetchDashboard = async () => {
    if (!isMounted.current && requestController.current) {
      return;
    }

    // Prevent multiple simultaneous requests.
    if (requestController.current) {
      return;
    }

    const token = localStorage.getItem("auth_token");

    if (!token) {
      setError("Authentication required. Please log in again.");
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    requestController.current = controller;

    setLoading(true);
    setError("");

    try {
      const headers = {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      };

      const [dashboardResponse, salesResponse, ordersResponse] =
        await Promise.all([
          axios.get(`${API_URL}/admin/dashboard`, {
            headers,
            signal: controller.signal,
          }),

          axios.get(`${API_URL}/admin/sales-report`, {
            headers,
            signal: controller.signal,
          }),

          axios.get(`${API_URL}/admin/orders`, {
            headers,
            signal: controller.signal,
          }),
        ]);

      const dashboardData = dashboardResponse.data?.data;
      const salesData = salesResponse.data?.data;
      const ordersData = ordersResponse.data?.data?.data;

      if (
        !dashboardData ||
        typeof dashboardData !== "object" ||
        !salesData ||
        typeof salesData !== "object" ||
        !Array.isArray(ordersData)
      ) {
        throw new Error("Invalid dashboard response received from server.");
      }

      const monthlyRevenue = Array.isArray(salesData.monthly_revenue)
        ? salesData.monthly_revenue
        : [];

      const validMonthlyRevenue = monthlyRevenue.filter((item) => {
        const year = Number(item?.year);
        const month = Number(item?.month);
        const revenue = Number(item?.revenue);

        return (
          Number.isInteger(year) &&
          Number.isInteger(month) &&
          month >= 1 &&
          month <= 12 &&
          Number.isFinite(revenue) &&
          revenue >= 0
        );
      });

      if (!isMounted.current) return;

      setStats({
        total_orders: safeNumber(dashboardData.total_orders),
        total_products: safeNumber(dashboardData.total_products),
        total_customers: safeNumber(dashboardData.total_customers),
        pending_orders: safeNumber(dashboardData.pending_orders),
      });

      setSales({
        total_revenue: safeNumber(salesData.total_revenue),
        delivered_orders: safeNumber(salesData.delivered_orders),
        monthly_revenue: validMonthlyRevenue,
      });

      setRecentOrders(ordersData);
    } catch (error) {
      if (axios.isCancel(error)) return;

      console.error("Dashboard error:", error);

      if (isMounted.current) {
        setError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load dashboard data.",
        );
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }

      requestController.current = null;
    }
  };

  const safeNumber = (value) => {
    const number = Number(value);

    return Number.isFinite(number) && number >= 0 ? number : 0;
  };

  const formatPrice = (amount) => {
    return `₹${safeNumber(amount).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const formatDate = (date) => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "N/A";
    }

    return parsedDate.toLocaleDateString("en-IN");
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: "bg-yellow-100 text-yellow-700",
      confirmed: "bg-blue-100 text-blue-700",
      processing: "bg-indigo-100 text-indigo-700",
      shipped: "bg-purple-100 text-purple-700",
      delivered: "bg-green-100 text-green-700",
      cancelled: "bg-red-100 text-red-700",
    };

    return (
      colors[String(status || "").toLowerCase()] || "bg-gray-100 text-gray-700"
    );
  };

  const cards = [
    {
      title: "Total Orders",
      value: stats.total_orders,
      icon: "📦",
      color: "text-blue-600",
      background: "bg-blue-50",
    },
    {
      title: "Total Products",
      value: stats.total_products,
      icon: "🛍️",
      color: "text-violet-600",
      background: "bg-violet-50",
    },
    {
      title: "Total Customers",
      value: stats.total_customers,
      icon: "👥",
      color: "text-green-600",
      background: "bg-green-50",
    },
    {
      title: "Pending Orders",
      value: stats.pending_orders,
      icon: "⏳",
      color: "text-orange-600",
      background: "bg-orange-50",
    },
  ];

  const monthlyRevenue = sales.monthly_revenue;

  const maxRevenue = Math.max(
    ...monthlyRevenue.map((item) => safeNumber(item.revenue)),
    0,
  );

  if (loading) {
    return (
      <div className="p-10 text-center text-gray-600">Loading dashboard...</div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl bg-white p-8 text-center">
        <p className="text-red-600">{error}</p>

        <button
          onClick={fetchDashboard}
          disabled={loading}
          className="mt-4 rounded-lg bg-violet-600 px-5 py-2 text-white disabled:opacity-50"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Dashboard Heading */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Admin Dashboard</h1>

        <p className="mt-1 text-sm text-gray-500">
          Overview of your store performance.
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.title} className="rounded-xl bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{card.title}</p>

                <h2 className="mt-3 text-3xl font-bold text-gray-800">
                  {card.value}
                </h2>
              </div>

              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl text-2xl ${card.background}`}
              >
                {card.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Revenue and Delivered Orders */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-500">Total Revenue</p>

          <h2 className="mt-3 text-3xl font-bold text-green-600">
            {formatPrice(sales.total_revenue)}
          </h2>

          <p className="mt-2 text-xs text-gray-400">
            Revenue from delivered orders
          </p>
        </div>

        <div className="rounded-xl bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-500">Delivered Orders</p>

          <h2 className="mt-3 text-3xl font-bold text-blue-600">
            {sales.delivered_orders}
          </h2>

          <p className="mt-2 text-xs text-gray-400">
            Successfully delivered orders
          </p>
        </div>
      </div>

      {/* Monthly Revenue Chart */}
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-gray-800">Monthly Revenue</h2>

        <p className="mt-1 text-sm text-gray-500">
          Revenue generated from delivered orders.
        </p>

        {monthlyRevenue.length === 0 ? (
          <p className="py-10 text-center text-gray-500">
            No revenue data available yet.
          </p>
        ) : (
          <div className="mt-8 space-y-5">
            {monthlyRevenue.map((item, index) => {
              const revenue = safeNumber(item.revenue);

              const percentage =
                maxRevenue > 0 ? (revenue / maxRevenue) * 100 : 0;

              const monthName = new Date(
                Number(item.year),
                Number(item.month) - 1,
              ).toLocaleDateString("en-IN", {
                month: "short",
                year: "numeric",
              });

              return (
                <div key={`${item.year}-${item.month}-${index}`}>
                  <div className="mb-2 flex justify-between gap-3 text-sm">
                    <span className="font-medium text-gray-700">
                      {monthName}
                    </span>

                    <span className="font-semibold text-gray-800">
                      {formatPrice(revenue)}
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-violet-600 transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Orders */}
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-800">Recent Orders</h2>

            <p className="mt-1 text-sm text-gray-500">
              Latest customer orders.
            </p>
          </div>

          <a
            href="/orders"
            className="text-sm font-semibold text-violet-600 hover:underline"
          >
            View All
          </a>
        </div>

        {recentOrders.length === 0 ? (
          <p className="py-8 text-center text-gray-500">No orders available.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b text-sm text-gray-500">
                  <th className="p-3">Order Number</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Date</th>
                </tr>
              </thead>

              <tbody>
                {recentOrders.map((order, index) => (
                  <tr
                    key={order.id ?? index}
                    className="border-b last:border-0 hover:bg-gray-50"
                  >
                    <td className="p-3 font-medium text-gray-800">
                      {order.order_number || "N/A"}
                    </td>

                    <td className="p-3 text-gray-600">
                      {order.user?.name || "Customer"}
                    </td>

                    <td className="p-3 font-medium text-gray-800">
                      {formatPrice(order.total_amount)}
                    </td>

                    <td className="p-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusColor(order.status)}`}
                      >
                        {order.status || "Unknown"}
                      </span>
                    </td>

                    <td className="p-3 text-sm text-gray-500">
                      {formatDate(order.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminDashboard;
