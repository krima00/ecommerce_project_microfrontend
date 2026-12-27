import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

const API_URL = "http://127.0.0.1:8000/api";

function PaymentHistory() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  const paymentStatusClass = (status) => {
    const styles = {
      pending: "bg-yellow-100 text-yellow-700",
      paid: "bg-green-100 text-green-700",
      cancelled: "bg-red-100 text-red-700",
    };

    return styles[status] || "bg-gray-100 text-gray-700";
  };

  const fetchPayments = async () => {
    try {
      setError("");

      const response = await axios.get(`${API_URL}/orders`, {
        headers: getHeaders(),
      });

      const result = response.data.data;
      const orders = Array.isArray(result) ? result : result?.data || [];

      setPayments(orders.filter((order) => order.payment));
    } catch (error) {
      console.error(error);
      setError(
        error.response?.data?.message || "Unable to load payment history.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-gray-600">Loading payment history...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">

        {/* Heading */}
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-violet-600">
            Transactions
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            Payment History
          </h1>

          <p className="mt-2 text-gray-500">
            View your order payments and their current status.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}

            <button
              onClick={fetchPayments}
              className="ml-3 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Payment Records */}
        {payments.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-sm">
            <div className="text-5xl">💳</div>

            <h2 className="mt-4 text-xl font-bold text-gray-900">
              No Payment Records
            </h2>

            <p className="mt-2 text-gray-500">
              Your payment history will appear here after placing an order.
            </p>

            <Link
              to="/products"
              className="mt-6 inline-block rounded-xl bg-violet-700 px-6 py-3 font-semibold text-white hover:bg-violet-800"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-100 p-5">
              <h2 className="font-bold text-gray-900">
                All Transactions ({payments.length})
              </h2>
            </div>

            <div className="divide-y divide-gray-100">
              {payments.map((order) => {
                const status = order.payment?.payment_status || "pending";

                return (
                  <div
                    key={order.id}
                    className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <Link
                        to={`/orders/${order.id}`}
                        className="font-bold text-violet-700 hover:text-violet-900"
                      >
                        {order.order_number}
                      </Link>

                      <p className="mt-1 text-sm text-gray-500">
                        Order date: {formatDate(order.created_at)}
                      </p>

                      <p className="mt-2 text-sm text-gray-600">
                        Payment Method:{" "}
                        <span className="font-semibold uppercase text-gray-900">
                          {order.payment.payment_method || "COD"}
                        </span>
                      </p>
                    </div>

                    <div className="sm:text-right">
                      <p className="text-lg font-bold text-gray-900">
                        ₹{formatPrice(order.total_amount)}
                      </p>

                      <span
                        className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${paymentStatusClass(status)}`}
                      >
                        {status}
                      </span>

                      <p className="mt-2 text-xs text-gray-500">
                        {status === "paid"
                          ? "Payment received successfully."
                          : status === "cancelled"
                            ? "Payment cancelled."
                            : "Cash collection is pending."}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default PaymentHistory;
