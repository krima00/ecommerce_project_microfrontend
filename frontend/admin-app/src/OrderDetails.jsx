import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useParams } from "react-router-dom";

const API_URL = "http://127.0.0.1:8000/api";

function OrderDetails() {
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let isMounted = true;

    const fetchOrder = async () => {
      try {
        setLoading(true);
        setError("");
        setOrder(null);

        // Validate order ID
        const orderId = Number(id);

        if (!Number.isInteger(orderId) || orderId <= 0) {
          throw new Error("Invalid order ID.");
        }

        // Check authentication
        const token = localStorage.getItem("auth_token");

        if (!token) {
          throw new Error("Authentication required. Please log in again.");
        }

        const response = await axios.get(`${API_URL}/admin/orders/${orderId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          signal: controller.signal,
        });

        const orderData = response.data?.data;

        // Validate API response
        if (
          !orderData ||
          typeof orderData !== "object" ||
          Array.isArray(orderData)
        ) {
          throw new Error("Invalid order details received from server.");
        }

        if (!Array.isArray(orderData.items)) {
          throw new Error("Invalid order items received from server.");
        }

        if (!isMounted) return;

        setOrder({
          ...orderData,
          items: orderData.items.filter(
            (item) => item && typeof item === "object",
          ),
          user:
            orderData.user && typeof orderData.user === "object"
              ? orderData.user
              : null,
          payment:
            orderData.payment && typeof orderData.payment === "object"
              ? orderData.payment
              : null,
        });
      } catch (error) {
        if (axios.isCancel(error)) return;

        console.error("Order details error:", error);

        if (isMounted) {
          setError(
            error.response?.data?.message ||
              error.message ||
              "Unable to load order details.",
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchOrder();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [id, retry]);

  // Safely format price
  const formatPrice = (amount) => {
    const value = Number(amount);

    const safeAmount = Number.isFinite(value) && value >= 0 ? value : 0;

    return safeAmount.toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  // Safely format date
  const formatDate = (date) => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "N/A";
    }

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Safely format quantity
  const formatQuantity = (quantity) => {
    const value = Number(quantity);

    return Number.isInteger(value) && value > 0 ? value : 0;
  };

  const statusStyle = (status) => {
    const styles = {
      pending: "bg-amber-50 text-amber-700 ring-amber-200",
      confirmed: "bg-blue-50 text-blue-700 ring-blue-200",
      processing: "bg-indigo-50 text-indigo-700 ring-indigo-200",
      shipped: "bg-purple-50 text-purple-700 ring-purple-200",
      delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
      cancelled: "bg-red-50 text-red-700 ring-red-200",
    };

    return (
      styles[String(status || "").toLowerCase()] ||
      "bg-gray-100 text-gray-700 ring-gray-200"
    );
  };

  const paymentStyle = (status) => {
    if (status === "paid") {
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    }

    if (status === "failed" || status === "cancelled") {
      return "bg-red-50 text-red-700 ring-red-200";
    }

    return "bg-amber-50 text-amber-700 ring-amber-200";
  };

  const cardClass = "rounded-2xl border border-gray-200/80 bg-white shadow-sm";

  const labelClass =
    "text-xs font-semibold uppercase tracking-wider text-gray-400";

  const valueClass = "mt-1.5 text-sm font-semibold text-gray-800";

  const totalItems =
    order?.items?.reduce(
      (total, item) => total + formatQuantity(item.quantity),
      0,
    ) || 0;

  // Loading screen
  if (loading) {
    return (
      <div className="flex min-h-[65vh] flex-col items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />

        <p className="mt-4 text-sm font-medium text-gray-500">
          Loading order details...
        </p>
      </div>
    );
  }

  // Error screen
  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-2xl">
          !
        </div>

        <h2 className="mt-4 text-lg font-bold text-red-800">
          Unable to load order
        </h2>

        <p className="mt-2 text-sm text-red-600">{error}</p>

        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => setRetry((previous) => previous + 1)}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Try Again
          </button>

          <Link
            to="/orders"
            className="rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-800"
          >
            Back to Orders
          </Link>
        </div>
      </div>
    );
  }

  // Order not found
  if (!order) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
        <div className="text-4xl">📦</div>

        <h2 className="mt-3 text-lg font-bold text-gray-800">
          Order not found
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          The requested order could not be found.
        </p>

        <Link
          to="/orders"
          className="mt-5 inline-flex text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          ← Back to Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-6 bg-gray-50/70 p-4 md:p-7">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-gray-400">
            <Link to="/" className="hover:text-indigo-600">
              Dashboard
            </Link>

            <span>/</span>

            <Link to="/orders" className="hover:text-indigo-600">
              Orders
            </Link>

            <span>/</span>

            <span className="font-medium text-indigo-600">Order Details</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
            Order Details
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            View and manage all information related to this order.
          </p>
        </div>

        <Link
          to="/orders"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
        >
          <span>←</span>
          Back to Orders
        </Link>
      </div>

      {/* Order Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600 p-6 text-white shadow-lg shadow-indigo-100 md:p-8">
        <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full bg-white/10" />

        <div className="pointer-events-none absolute -bottom-28 right-40 h-64 w-64 rounded-full bg-white/10" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <p className="text-sm font-medium text-indigo-100">ORDER NUMBER</p>

            <h2 className="mt-2 text-3xl font-bold tracking-wide">
              #{order.order_number || order.id}
            </h2>

            <p className="mt-3 text-sm text-indigo-100">
              Placed on {formatDate(order.created_at)}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="min-w-[145px] rounded-xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
              <p className="text-xs font-medium text-indigo-100">
                ORDER STATUS
              </p>

              <span className="mt-2 inline-flex rounded-lg bg-white px-3 py-1.5 text-xs font-bold capitalize text-indigo-700">
                {order.status || "Unknown"}
              </span>
            </div>

            <div className="min-w-[170px] rounded-xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
              <p className="text-xs font-medium text-indigo-100">
                TOTAL AMOUNT
              </p>

              <p className="mt-2 text-2xl font-bold">
                {formatPrice(order.total_amount)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className={`${cardClass} p-5`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={labelClass}>Total Products</p>

              <p className="mt-2 text-2xl font-bold text-gray-900">
                {order.items.length}
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-50 text-2xl">
              🛍️
            </div>
          </div>

          <p className="mt-2 text-xs text-gray-400">Different products</p>
        </div>

        <div className={`${cardClass} p-5`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={labelClass}>Total Quantity</p>

              <p className="mt-2 text-2xl font-bold text-gray-900">
                {totalItems}
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-2xl">
              📦
            </div>
          </div>

          <p className="mt-2 text-xs text-gray-400">Items ordered</p>
        </div>

        <div className={`${cardClass} p-5`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={labelClass}>Payment Status</p>

              <p className="mt-2 text-lg font-bold capitalize text-gray-900">
                {order.payment?.payment_status || "Pending"}
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-2xl">
              💳
            </div>
          </div>

          <p className="mt-2 text-xs text-gray-400">Payment information</p>
        </div>
      </div>

      {/* Order and Customer Information */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Order Information */}
        <div className={`${cardClass} p-5 md:p-6`}>
          <div className="mb-6 flex items-center gap-3 border-b border-gray-100 pb-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-xl">
              📋
            </div>

            <div>
              <h2 className="font-bold text-gray-900">Order Information</h2>

              <p className="mt-0.5 text-xs text-gray-400">
                Basic order details
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-6">
            <div>
              <p className={labelClass}>Order Number</p>
              <p className={valueClass}>{order.order_number || order.id}</p>
            </div>

            <div>
              <p className={labelClass}>Order Date</p>
              <p className={valueClass}>{formatDate(order.created_at)}</p>
            </div>

            <div>
              <p className={labelClass}>Order Status</p>

              <span
                className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${statusStyle(order.status)}`}
              >
                {order.status || "Unknown"}
              </span>
            </div>

            <div>
              <p className={labelClass}>Total Items</p>
              <p className={valueClass}>{totalItems} Items</p>
            </div>
          </div>
        </div>

        {/* Customer Information */}
        <div className={`${cardClass} p-5 md:p-6`}>
          <div className="mb-6 flex items-center gap-3 border-b border-gray-100 pb-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl">
              👤
            </div>

            <div>
              <h2 className="font-bold text-gray-900">Customer Information</h2>

              <p className="mt-0.5 text-xs text-gray-400">
                Customer contact details
              </p>
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <p className={labelClass}>Customer Name</p>
              <p className={valueClass}>{order.user?.name || "N/A"}</p>
            </div>

            <div>
              <p className={labelClass}>Email Address</p>
              <p className={`${valueClass} break-all`}>
                {order.user?.email || "N/A"}
              </p>
            </div>

            <div>
              <p className={labelClass}>Customer ID</p>
              <p className={valueClass}>{order.user?.id || "N/A"}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Ordered Products */}
      <div className={`${cardClass} overflow-hidden`}>
        <div className="flex flex-col justify-between gap-3 border-b border-gray-100 p-5 md:flex-row md:items-center md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-xl">
              🛍️
            </div>

            <div>
              <h2 className="font-bold text-gray-900">Ordered Products</h2>

              <p className="mt-1 text-xs text-gray-400">
                All products included in this order
              </p>
            </div>
          </div>

          <span className="w-fit rounded-lg bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700">
            {order.items.length} Products
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left">
            <thead className="bg-gray-50">
              <tr className="text-xs uppercase tracking-wider text-gray-500">
                <th className="px-6 py-4 font-semibold">Product</th>
                <th className="px-6 py-4 font-semibold">Unit Price</th>
                <th className="px-6 py-4 font-semibold">Quantity</th>
                <th className="px-6 py-4 text-right font-semibold">
                  Line Total
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {order.items.length > 0 ? (
                order.items.map((item, index) => (
                  <tr
                    key={item.id ?? index}
                    className="transition hover:bg-gray-50/80"
                  >
                    <td className="px-6 py-5">
                      <p className="font-semibold text-gray-800">
                        {item.product_name || "Unknown Product"}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        Product ID: {item.product_id || "N/A"}
                      </p>
                    </td>

                    <td className="px-6 py-5 text-sm text-gray-600">
                      {formatPrice(item.unit_price)}
                    </td>

                    <td className="px-6 py-5">
                      <span className="inline-flex min-w-10 justify-center rounded-lg bg-gray-100 px-3 py-1.5 text-sm font-semibold text-gray-700">
                        {formatQuantity(item.quantity)}
                      </span>
                    </td>

                    <td className="px-6 py-5 text-right text-sm font-bold text-gray-900">
                      {formatPrice(item.line_total)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="px-6 py-12 text-center">
                    <p className="text-sm text-gray-400">
                      No products found in this order.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delivery and Payment */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Delivery Address */}
        <div className={`${cardClass} p-5 md:p-6`}>
          <div className="mb-6 flex items-center gap-3 border-b border-gray-100 pb-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-xl">
              📍
            </div>

            <div>
              <h2 className="font-bold text-gray-900">Delivery Address</h2>

              <p className="mt-0.5 text-xs text-gray-400">
                Shipping and contact information
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-5">
            <p className="font-bold text-gray-900">
              {order.delivery_name || "N/A"}
            </p>

            <p className="mt-2 text-sm text-gray-600">
              {order.delivery_phone || "N/A"}
            </p>

            <div className="mt-4 space-y-1 text-sm leading-6 text-gray-600">
              {order.delivery_address_line1 && (
                <p>{order.delivery_address_line1}</p>
              )}

              {order.delivery_address_line2 && (
                <p>{order.delivery_address_line2}</p>
              )}

              <p>
                {[
                  order.delivery_city,
                  order.delivery_state,
                  order.delivery_postal_code,
                ]
                  .filter(Boolean)
                  .join(", ") || "N/A"}
              </p>

              {order.delivery_country && <p>{order.delivery_country}</p>}
            </div>
          </div>
        </div>

        {/* Payment Information */}
        <div className={`${cardClass} p-5 md:p-6`}>
          <div className="mb-6 flex items-center gap-3 border-b border-gray-100 pb-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-xl">
              💳
            </div>

            <div>
              <h2 className="font-bold text-gray-900">Payment Information</h2>

              <p className="mt-0.5 text-xs text-gray-400">
                Payment method and transaction details
              </p>
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <p className={labelClass}>Payment Method</p>

              <p className={`${valueClass} uppercase`}>
                {order.payment?.payment_method || "N/A"}
              </p>
            </div>

            <div>
              <p className={labelClass}>Payment Status</p>

              <span
                className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${paymentStyle(order.payment?.payment_status)}`}
              >
                {order.payment?.payment_status || "Pending"}
              </span>
            </div>

            <div>
              <p className={labelClass}>Payment Reference</p>

              <p className={valueClass}>
                {order.payment?.transaction_id || "N/A"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Order Summary */}
      <div className={`${cardClass} p-5 md:p-7`}>
        <div className="mb-6 flex items-center gap-3 border-b border-gray-100 pb-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-xl">
            🧾
          </div>

          <div>
            <h2 className="font-bold text-gray-900">Order Summary</h2>

            <p className="mt-0.5 text-xs text-gray-400">
              Complete payment breakdown
            </p>
          </div>
        </div>

        <div className="ml-auto max-w-md space-y-4">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Subtotal</span>

            <span className="font-semibold text-gray-800">
              {formatPrice(order.subtotal)}
            </span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Shipping</span>

            <span className="font-semibold text-gray-800">
              {formatPrice(order.shipping_amount)}
            </span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Discount</span>

            <span className="font-semibold text-emerald-600">
              -{formatPrice(order.discount_amount)}
            </span>
          </div>

          <div className="border-t border-dashed border-gray-200 pt-5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-bold text-gray-900">Total Amount</span>

              <span className="text-2xl font-bold text-indigo-600">
                {formatPrice(order.total_amount)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className="flex justify-end pb-5">
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-gray-800"
        >
          ← Back to Orders
        </Link>
      </div>
    </div>
  );
}

export default OrderDetails;
