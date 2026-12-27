import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import ConfirmDialog from "../../shared/ConfirmDialog";

const API_URL = "http://127.0.0.1:8000/api";

function OrderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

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
      paid: "bg-green-100 text-green-700",
    };

    return styles[status] || "bg-gray-100 text-gray-700";
  };

  const fetchOrder = async () => {
    try {
      setError("");

      const response = await axios.get(`${API_URL}/orders/${id}`, {
        headers: getHeaders(),
      });

      setOrder(response.data.data);
    } catch (error) {
      console.error(error);
      setError(
        error.response?.data?.message || "Unable to load order details.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  // Open confirmation dialog
  const confirmCancelOrder = () => {
    if (cancelling) return;

    setShowCancelDialog(true);
  };

  // Cancel order after confirmation
  const cancelOrder = async () => {
    if (cancelling) return;

    try {
      setCancelling(true);
      setError("");
      setMessage("");

      const response = await axios.post(
        `${API_URL}/orders/${id}/cancel`,
        {},
        { headers: getHeaders() },
      );

      setMessage(response.data.message || "Order cancelled successfully.");

      setShowCancelDialog(false);

      await fetchOrder();
    } catch (error) {
      console.error(error);
      setError(error.response?.data?.message || "Unable to cancel order.");
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-gray-600">Loading order details...</p>
      </div>
    );
  }

  if (error && !order) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="rounded-xl bg-red-50 p-5 text-red-700">{error}</div>

        <Link
          to="/orders"
          className="mt-5 inline-block font-semibold text-violet-700"
        >
          ← Back to Orders
        </Link>
      </div>
    );
  }

  if (!order) return null;

  const paymentStatus = order.payment?.payment_status || "pending";

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/orders"
          className="mb-6 inline-flex font-semibold text-violet-700 hover:text-violet-900"
        >
          ← Back to Orders
        </Link>

        {message && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Heading */}
        <div className="mb-7 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-wider text-violet-600">
            Order Details
          </p>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {order.order_number}
              </h1>

              <p className="mt-2 text-sm text-gray-500">
                Ordered on {formatDate(order.created_at)}
              </p>
            </div>

            <span
              className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${statusClass(order.status)}`}
            >
              {order.status}
            </span>
          </div>
        </div>

        {/* Products */}
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900">Ordered Products</h2>

          <div className="mt-4 divide-y divide-gray-100">
            {order.items?.length > 0 ? (
              order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 py-4"
                >
                  <div>
                    <p className="font-semibold text-gray-900">
                      {item.product_name}
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      Quantity: {item.quantity}
                    </p>
                  </div>

                  <p className="font-semibold text-gray-900">
                    ₹{formatPrice(item.line_total)}
                  </p>
                </div>
              ))
            ) : (
              <p className="py-4 text-sm text-gray-500">
                No product details available.
              </p>
            )}
          </div>
        </section>

        {/* Price Summary */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900">Price Summary</h2>

          <div className="mt-5 space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Subtotal</span>
              <span className="font-medium text-gray-900">
                ₹{formatPrice(order.subtotal)}
              </span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Shipping</span>
              <span className="font-medium text-gray-900">
                ₹{formatPrice(order.shipping_amount)}
              </span>
            </div>

            <div className="flex justify-between border-t border-gray-200 pt-4">
              <span className="font-bold text-gray-900">Total</span>
              <span className="text-xl font-bold text-violet-700">
                ₹{formatPrice(order.total_amount)}
              </span>
            </div>
          </div>
        </section>

        {/* Delivery Address */}
        {order.address && (
          <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-gray-900">
              Delivery Address
            </h2>

            <p className="mt-3 text-sm leading-7 text-gray-600">
              {order.address.full_name}
              <br />
              {order.address.address_line1}
              {order.address.address_line2 && (
                <>
                  <br />
                  {order.address.address_line2}
                </>
              )}
              <br />
              {order.address.city}, {order.address.state}
              <br />
              {order.address.postal_code}, {order.address.country}
              <br />
              Phone: {order.address.phone}
            </p>
          </section>
        )}

        {/* Payment Information */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900">
            Payment Information
          </h2>

          <div className="mt-4 flex flex-wrap justify-between gap-3 border-b border-gray-100 pb-4 text-sm">
            <span className="text-gray-500">Payment Method</span>

            <span className="font-semibold uppercase text-gray-900">
              {order.payment?.payment_method || "COD"}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap justify-between gap-3 text-sm">
            <span className="text-gray-500">Payment Status</span>

            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClass(paymentStatus)}`}
            >
              {paymentStatus}
            </span>
          </div>

          {paymentStatus === "pending" && (
            <p className="mt-3 text-sm text-gray-500">
              Cash payment will be confirmed after the admin verifies
              collection.
            </p>
          )}
        </section>

        {/* Cancel Order */}
        {order.status === "pending" && (
          <button
            type="button"
            onClick={confirmCancelOrder}
            disabled={cancelling}
            className="mt-6 rounded-xl bg-red-600 px-6 py-3 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            Cancel Order
          </button>
        )}

        {/* Shared Confirmation Dialog */}
        <ConfirmDialog
          isOpen={showCancelDialog}
          title="Cancel Order?"
          message="Are you sure you want to cancel this order? This action cannot be undone."
          confirmText="Yes, Cancel Order"
          cancelText="Keep Order"
          onConfirm={cancelOrder}
          onClose={() => setShowCancelDialog(false)}
          loading={cancelling}
          variant="danger"
        />
      </div>
    </div>
  );
}

export default OrderDetails;
