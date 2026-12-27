import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

const API_URL = "http://127.0.0.1:8000/api";

function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
    Accept: "application/json",
  });

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const statusClass = (status) => {
    const styles = {
      pending: "bg-yellow-100 text-yellow-700",
      confirmed: "bg-blue-100 text-blue-700",
      processing: "bg-indigo-100 text-indigo-700",
      shipped: "bg-purple-100 text-purple-700",
      delivered: "bg-green-100 text-green-700",
      cancelled: "bg-red-100 text-red-700",
    };

    return styles[status] || "bg-gray-100 text-gray-700";
  };

  const fetchOrders = async () => {
    try {
      setError("");

      const response = await axios.get(`${API_URL}/orders`, {
        headers: getHeaders(),
      });

      const result = response.data.data;
      const orderList = Array.isArray(result) ? result : result?.data || [];

      setOrders(orderList);
    } catch (error) {
      console.error(error);
      setError(error.response?.data?.message || "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-violet-200 border-t-violet-700" />
          <p className="text-gray-600">Loading your orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        {/* Heading */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-violet-600">
              Your Shopping
            </p>

            <h1 className="mt-2 text-3xl font-bold text-gray-900">My Orders</h1>

            <p className="mt-2 text-gray-500">View and track your purchases.</p>
          </div>

        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}

            <button
              onClick={fetchOrders}
              className="ml-3 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Orders */}
        <section>
          <h2 className="mb-5 text-xl font-bold text-gray-900">
            All Orders ({orders.length})
          </h2>

          {orders.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-sm">
              <div className="text-5xl">📦</div>

              <h2 className="mt-4 text-xl font-bold text-gray-900">
                No Orders Yet
              </h2>

              <p className="mt-2 text-gray-500">
                You have not placed any orders yet.
              </p>

              <Link
                to="/products"
                className="mt-6 inline-block rounded-xl bg-violet-700 px-6 py-3 font-semibold text-white hover:bg-violet-800"
              >
                Start Shopping
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="font-bold text-gray-900">
                        {order.order_number}
                      </h3>

                      <p className="mt-1 text-sm text-gray-500">
                        Placed on {formatDate(order.created_at)}
                      </p>

                      <p className="mt-2 text-sm text-gray-500">
                        {order.items?.length || 0} product(s)
                      </p>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="text-lg font-bold text-gray-900">
                        ₹{formatPrice(order.total_amount)}
                      </p>

                      <span
                        className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClass(order.status)}`}
                      >
                        {order.status}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                    <p className="text-sm text-gray-500">
                      Payment:{" "}
                      <span className="font-medium uppercase text-gray-700">
                        {order.payment?.payment_method || "COD"}
                      </span>
                    </p>

                    <button
                      onClick={() => navigate(`/orders/${order.id}`)}
                      className="font-semibold text-violet-700 hover:text-violet-900"
                    >
                      View Details →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default Orders;
