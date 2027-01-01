import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";

const API_URL = "http://127.0.0.1:8000/api";

function CustomerDashboard() {
  const { t, i18n } = useTranslation();

  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    const token = localStorage.getItem("auth_token");

    try {
      setLoading(true);
      setError("");

      const headers = {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      };

      const [userResponse, orderResponse] = await Promise.all([
        axios.get(`${API_URL}/user`, { headers }),
        axios.get(`${API_URL}/orders`, { headers }),
      ]);

      setUser(userResponse.data);

      const orderData = orderResponse.data.data;

      setOrders(orderData.data || []);
      setTotalOrders(orderData.total || 0);
    } catch (err) {
      console.error("Dashboard error:", err);
      setError(t("customerDashboard.loadError"));
    } finally {
      setLoading(false);
    }
  };

  const pendingOrders = orders.filter(
    (order) => order.status === "pending",
  ).length;

  const deliveredOrders = orders.filter(
    (order) => order.status === "delivered",
  ).length;

  const localeMap = {
    en: "en-IN",
    hi: "hi-IN",
    gu: "gu-IN",
    mr: "mr-IN",
  };

  const currentLocale = localeMap[i18n.language] || "en-IN";

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString(currentLocale);
  };

  const formatPrice = (price) => {
    return `₹${Number(price).toLocaleString(currentLocale, {
      minimumFractionDigits: 2,
    })}`;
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

    return colors[status] || "bg-gray-100 text-gray-700";
  };

  if (loading) {
    return (
      <div className="p-10 text-center text-gray-600">
        {t("customerDashboard.loading")}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-10 text-center">
        <p className="text-red-600">{error}</p>

        <button
          onClick={fetchDashboardData}
          className="mt-4 rounded-lg bg-violet-600 px-5 py-2 text-white"
        >
          {t("customerDashboard.tryAgain")}
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6 md:p-10">
      {/* Welcome Section */}
      <div className="mb-8 rounded-2xl bg-gradient-to-r from-violet-700 to-indigo-600 p-8 text-white shadow-lg">
        <h1 className="text-3xl font-bold">
          {t("customerDashboard.welcome", {
            name: user?.name || t("customerDashboard.customer"),
          })}
        </h1>

        <p className="mt-2 text-violet-100">
          {t("customerDashboard.description")}
        </p>

        <p className="mt-3 text-sm text-violet-200">{user?.email}</p>
      </div>

      {/* Dashboard Statistics */}
      <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-500">
            {t("customerDashboard.totalOrders")}
          </p>
          <h2 className="mt-2 text-3xl font-bold text-violet-700">
            {totalOrders}
          </h2>
        </div>

        <div className="rounded-xl bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-500">
            {t("customerDashboard.pendingOrders")}
          </p>
          <h2 className="mt-2 text-3xl font-bold text-yellow-600">
            {pendingOrders}
          </h2>
        </div>

        <div className="rounded-xl bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-500">
            {t("customerDashboard.deliveredOrders")}
          </p>
          <h2 className="mt-2 text-3xl font-bold text-green-600">
            {deliveredOrders}
          </h2>
        </div>

        <div className="rounded-xl bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-500">
            {t("customerDashboard.account")}
          </p>
          <h2 className="mt-2 text-xl font-bold text-gray-800">
            {t("customerDashboard.active")}
          </h2>
        </div>
      </div>

      {/* Quick Links */}
      <div className="mb-8">
        <h2 className="mb-4 text-xl font-bold text-gray-800">
          {t("customerDashboard.quickActions")}
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Link
            to="/products"
            className="rounded-xl bg-white p-5 shadow-sm transition hover:shadow-md"
          >
            <h3 className="font-semibold text-violet-700">
              {t("customerDashboard.browseProducts")}
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {t("customerDashboard.browseDescription")}
            </p>
          </Link>

          <Link
            to="/cart"
            className="rounded-xl bg-white p-5 shadow-sm transition hover:shadow-md"
          >
            <h3 className="font-semibold text-violet-700">
              {t("customerDashboard.myCart")}
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {t("customerDashboard.cartDescription")}
            </p>
          </Link>

          <Link
            to="/orders"
            className="rounded-xl bg-white p-5 shadow-sm transition hover:shadow-md"
          >
            <h3 className="font-semibold text-violet-700">
              {t("customerDashboard.myOrders")}
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {t("customerDashboard.ordersDescription")}
            </p>
          </Link>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800">
            {t("customerDashboard.recentOrders")}
          </h2>

          <Link
            to="/orders"
            className="text-sm font-semibold text-violet-700 hover:underline"
          >
            {t("customerDashboard.viewAll")}
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-gray-500">
              {t("customerDashboard.emptyOrders")}
            </p>

            <Link
              to="/products"
              className="mt-4 inline-block rounded-lg bg-violet-600 px-5 py-2 text-white"
            >
              {t("customerDashboard.startShopping")}
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b text-sm text-gray-500">
                  <th className="p-3">{t("customerDashboard.orderNumber")}</th>
                  <th className="p-3">{t("customerDashboard.date")}</th>
                  <th className="p-3">{t("customerDashboard.amount")}</th>
                  <th className="p-3">{t("customerDashboard.status")}</th>
                  <th className="p-3">{t("customerDashboard.action")}</th>
                </tr>
              </thead>

              <tbody>
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    className="border-b last:border-0 hover:bg-gray-50"
                  >
                    <td className="p-3 font-medium text-gray-800">
                      {order.order_number}
                    </td>

                    <td className="p-3 text-sm text-gray-600">
                      {formatDate(order.created_at)}
                    </td>

                    <td className="p-3 font-medium text-gray-800">
                      {formatPrice(order.total_amount)}
                    </td>

                    <td className="p-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusColor(order.status)}`}
                      >
                        {t(`customerDashboard.status.${order.status}`, {
                          defaultValue: order.status,
                        })}
                      </span>
                    </td>

                    <td className="p-3">
                      <Link
                        to={`/orders/${order.id}`}
                        className="text-sm font-semibold text-violet-700 hover:underline"
                      >
                        {t("customerDashboard.view")}
                      </Link>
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

export default CustomerDashboard;
