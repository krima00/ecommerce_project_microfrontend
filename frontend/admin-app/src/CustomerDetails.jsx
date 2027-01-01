import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { Link, useParams } from "react-router-dom";

const API_URL = "http://127.0.0.1:8000/api";

function CustomerDetails() {
  const { id } = useParams();

  const [customer, setCustomer] = useState(null);
  const [totalSpent, setTotalSpent] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch customer details
  const fetchCustomer = useCallback(
    async (signal) => {
      const customerId = Number(id);

      // Validate customer ID
      if (!Number.isInteger(customerId) || customerId <= 0) {
        setCustomer(null);
        setError("Invalid customer ID.");
        setLoading(false);
        return;
      }

      const token = localStorage.getItem("auth_token");

      // Check authentication
      if (!token) {
        setCustomer(null);
        setError("Your session has expired. Please login again.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const response = await axios.get(
          `${API_URL}/admin/customers/${customerId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/json",
            },
            signal,
          },
        );

        // Validate API response
        const result = response.data?.data;
        const customerData = result?.customer;

        if (
          !customerData ||
          typeof customerData !== "object" ||
          !Number.isInteger(Number(customerData.id)) ||
          !Array.isArray(customerData.orders)
        ) {
          throw new Error("Invalid customer details received from server.");
        }

        setCustomer({
          ...customerData,
          orders: customerData.orders.filter(
            (order) =>
              order &&
              Number.isInteger(Number(order.id)) &&
              Number(order.id) > 0,
          ),
        });

        const spent = Number(result.total_spent);

        setTotalSpent(Number.isFinite(spent) && spent >= 0 ? spent : 0);
      } catch (error) {
        if (error.code === "ERR_CANCELED") return;

        setCustomer(null);

        setError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load customer details.",
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [id],
  );

  useEffect(() => {
    const controller = new AbortController();

    fetchCustomer(controller.signal);

    return () => {
      controller.abort();
    };
  }, [fetchCustomer]);

  // Format price safely
  const formatPrice = (amount) => {
    const value = Number(amount);

    const safeAmount = Number.isFinite(value) ? value : 0;

    return safeAmount.toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  // Format date safely
  const formatDate = (date) => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "N/A";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Safe customer name
  const customerName =
    typeof customer?.name === "string" && customer.name.trim()
      ? customer.name.trim()
      : "Unknown Customer";

  // Safe order count
  const ordersCount = Number(customer?.orders_count);

  const safeOrdersCount =
    Number.isInteger(ordersCount) && ordersCount >= 0 ? ordersCount : 0;

  // Safe orders
  const orders = Array.isArray(customer?.orders) ? customer.orders : [];

  // Order status colors
  const statusStyle = (status) => {
    const styles = {
      pending: "bg-amber-50 text-amber-700 ring-amber-200",
      confirmed: "bg-blue-50 text-blue-700 ring-blue-200",
      processing: "bg-indigo-50 text-indigo-700 ring-indigo-200",
      shipped: "bg-purple-50 text-purple-700 ring-purple-200",
      delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
      cancelled: "bg-red-50 text-red-700 ring-red-200",
    };

    return styles[status] || "bg-gray-100 text-gray-700 ring-gray-200";
  };

  // Payment status colors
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

  // Loading
  if (loading) {
    return (
      <div className="flex min-h-[65vh] flex-col items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />

        <p className="mt-4 text-sm text-gray-500">
          Loading customer details...
        </p>
      </div>
    );
  }

  // Error
  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-2xl">
          !
        </div>

        <h2 className="mt-4 text-lg font-bold text-red-800">
          Unable to load customer
        </h2>

        <p className="mt-2 text-sm text-red-600">{error}</p>

        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => fetchCustomer()}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Try Again
          </button>

          <Link
            to="/customers"
            className="rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-800"
          >
            Back to Customers
          </Link>
        </div>
      </div>
    );
  }

  // Customer not found
  if (!customer) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
        <div className="text-4xl">👤</div>

        <h2 className="mt-3 font-bold text-gray-800">Customer not found</h2>

        <Link
          to="/customers"
          className="mt-4 inline-block text-sm font-semibold text-indigo-600"
        >
          ← Back to Customers
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-6 bg-gray-50/70 p-4 md:p-7">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-gray-400">
            <Link to="/" className="hover:text-indigo-600">
              Dashboard
            </Link>

            <span>/</span>

            <Link to="/customers" className="hover:text-indigo-600">
              Customers
            </Link>

            <span>/</span>

            <span className="font-medium text-indigo-600">
              Customer Details
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
            Customer Details
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            View customer profile, statistics and order history.
          </p>
        </div>

        <Link
          to="/customers"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-indigo-50 hover:text-indigo-700"
        >
          ← Back to Customers
        </Link>
      </div>

      {/* Customer Profile Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600 p-6 text-white shadow-lg shadow-indigo-100 md:p-8">
        <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full bg-white/10" />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-white/30 bg-white/15 text-4xl font-bold backdrop-blur">
            {customerName.charAt(0).toUpperCase()}
          </div>

          <div>
            <p className="text-sm font-medium text-indigo-100">
              CUSTOMER PROFILE
            </p>

            <h2 className="mt-1 text-2xl font-bold">{customerName}</h2>

            <p className="mt-1 break-all text-sm text-indigo-100">
              {customer.email || "N/A"}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold">
                Customer #{customer.id}
              </span>

              <span className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold">
                Registered {formatDate(customer.created_at)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className={`${cardClass} p-5`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={labelClass}>Total Orders</p>

              <h2 className="mt-2 text-3xl font-bold text-gray-900">
                {safeOrdersCount}
              </h2>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-2xl">
              📦
            </div>
          </div>

          <p className="mt-2 text-xs text-gray-400">
            Total orders placed by this customer
          </p>
        </div>

        <div className={`${cardClass} p-5`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={labelClass}>Total Spent</p>

              <h2 className="mt-2 text-2xl font-bold text-emerald-600">
                {formatPrice(totalSpent)}
              </h2>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-2xl">
              💰
            </div>
          </div>

          <p className="mt-2 text-xs text-gray-400">
            Total spent on delivered orders
          </p>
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
              Registered customer details
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <p className={labelClass}>Customer Name</p>

            <p className="mt-2 text-sm font-semibold text-gray-800">
              {customerName}
            </p>
          </div>

          <div>
            <p className={labelClass}>Email Address</p>

            <p className="mt-2 break-all text-sm font-semibold text-gray-800">
              {customer.email || "N/A"}
            </p>
          </div>

          <div>
            <p className={labelClass}>Customer ID</p>

            <p className="mt-2 text-sm font-semibold text-gray-800">
              #{customer.id}
            </p>
          </div>

          <div>
            <p className={labelClass}>Registration Date</p>

            <p className="mt-2 text-sm font-semibold text-gray-800">
              {formatDate(customer.created_at)}
            </p>
          </div>
        </div>
      </div>

      {/* Order History */}
      <div className={`${cardClass} overflow-hidden`}>
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-3 border-b border-gray-100 p-5 md:flex-row md:items-center md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-xl">
              🛍️
            </div>

            <div>
              <h2 className="font-bold text-gray-900">Order History</h2>

              <p className="mt-1 text-xs text-gray-400">
                Orders placed by this customer
              </p>
            </div>
          </div>

          <span className="w-fit rounded-lg bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700">
            {orders.length} Orders
          </span>
        </div>

        {/* Orders Table */}
        <div className="overflow-x-auto">
          {orders.length > 0 ? (
            <table className="w-full min-w-[950px] text-left">
              <thead className="bg-gray-50">
                <tr className="text-xs uppercase tracking-wider text-gray-500">
                  <th className="px-6 py-4 font-semibold">Order Number</th>

                  <th className="px-6 py-4 font-semibold">Date</th>

                  <th className="px-6 py-4 font-semibold">Items</th>

                  <th className="px-6 py-4 font-semibold">Total Amount</th>

                  <th className="px-6 py-4 font-semibold">Payment</th>

                  <th className="px-6 py-4 font-semibold">Status</th>

                  <th className="px-6 py-4 text-right font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {orders.map((order) => {
                  const orderStatus =
                    typeof order.status === "string" ? order.status : "N/A";

                  const paymentStatus = order.payment?.payment_status || "N/A";

                  const orderNumber = order.order_number || order.id;

                  const productCount = Array.isArray(order.items)
                    ? order.items.length
                    : 0;

                  return (
                    <tr
                      key={order.id}
                      className="transition hover:bg-gray-50/80"
                    >
                      <td className="px-6 py-5">
                        <p className="font-semibold text-gray-800">
                          #{orderNumber}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          Order ID: {order.id}
                        </p>
                      </td>

                      <td className="px-6 py-5 text-sm text-gray-500">
                        {formatDate(order.created_at)}
                      </td>

                      <td className="px-6 py-5 text-sm text-gray-600">
                        {productCount} Products
                      </td>

                      <td className="px-6 py-5 text-sm font-bold text-gray-800">
                        {formatPrice(order.total_amount)}
                      </td>

                      <td className="px-6 py-5">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${paymentStyle(paymentStatus)}`}
                        >
                          {paymentStatus}
                        </span>
                      </td>

                      <td className="px-6 py-5">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${statusStyle(orderStatus)}`}
                        >
                          {orderStatus}
                        </span>
                      </td>

                      <td className="px-6 py-5 text-right">
                        <Link
                          to={`/orders/${order.id}`}
                          className="inline-flex whitespace-nowrap rounded-lg border border-indigo-100 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                        >
                          View Order →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="px-6 py-16 text-center">
              <div className="text-4xl">📦</div>

              <h3 className="mt-3 font-semibold text-gray-700">
                No orders yet
              </h3>

              <p className="mt-1 text-sm text-gray-400">
                This customer has not placed any orders yet.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex justify-end pb-5">
        <Link
          to="/customers"
          className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-gray-800"
        >
          ← Back to Customers
        </Link>
      </div>
    </div>
  );
}

export default CustomerDetails;
