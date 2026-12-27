import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import ConfirmDialog from "../../shared/ConfirmDialog";

const API_URL = "http://127.0.0.1:8000/api";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  const [updatingId, setUpdatingId] = useState(null);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");

  // Confirmation dialog states
  const [showStatusDialog, setShowStatusDialog] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState("");

  const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
    Accept: "application/json",
  });

  // Format price
  const formatPrice = (price) =>
    Number(price || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    });

  // Format date
  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Order status styling
  const statusClass = (orderStatus) => {
    switch (orderStatus) {
      case "pending":
        return "bg-amber-100 text-amber-700";
      case "confirmed":
        return "bg-blue-100 text-blue-700";
      case "processing":
        return "bg-indigo-100 text-indigo-700";
      case "shipped":
        return "bg-purple-100 text-purple-700";
      case "delivered":
        return "bg-green-100 text-green-700";
      case "cancelled":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  // Fetch orders
  const fetchOrders = async (
    page = 1,
    filters = { search, status, paymentStatus },
  ) => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(`${API_URL}/admin/orders`, {
        headers: getHeaders(),
        params: {
          search: filters.search,
          status: filters.status,
          payment_status: filters.paymentStatus,
          page,
        },
      });

      const result = response.data.data;

      setOrders(result.data || []);
      setCurrentPage(result.current_page || 1);
      setLastPage(result.last_page || 1);
    } catch (error) {
      setError(error.response?.data?.message || "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders(1);
  }, []);

  // Apply filters
  const applyFilters = () => {
    setCurrentPage(1);
    fetchOrders(1, { search, status, paymentStatus });
  };

  // Clear filters
  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setPaymentStatus("");
    setCurrentPage(1);

    fetchOrders(1, {
      search: "",
      status: "",
      paymentStatus: "",
    });
  };

  // Open confirmation dialog
  const confirmStatusChange = (orderId, newStatus) => {
    setSelectedOrderId(orderId);
    setSelectedStatus(newStatus);
    setShowStatusDialog(true);
  };

  // Update order status
  const updateStatus = async (orderId, newStatus) => {
    try {
      setUpdatingId(orderId);
      setError("");
      setMessage("");

      await axios.put(
        `${API_URL}/admin/orders/${orderId}/status`,
        { status: newStatus },
        { headers: getHeaders() },
      );

      setMessage("Order status updated successfully.");

      await fetchOrders(currentPage, {
        search,
        status,
        paymentStatus,
      });

      return true;
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to update order status.",
      );

      return false;
    } finally {
      setUpdatingId(null);
    }
  };

  // Confirm status change
  const handleConfirmStatusChange = async () => {
    if (!selectedOrderId || !selectedStatus) return;

    const success = await updateStatus(selectedOrderId, selectedStatus);

    if (success) {
      setShowStatusDialog(false);
      setSelectedOrderId(null);
      setSelectedStatus("");
    }
  };

  // Close confirmation dialog
  const closeStatusDialog = () => {
    if (updatingId !== null) return;

    setShowStatusDialog(false);
    setSelectedOrderId(null);
    setSelectedStatus("");
  };

  return (
    <div className="min-h-screen space-y-6 bg-gray-50/70 p-4 md:p-7">
      {/* Header */}
      <div>
        <p className="mb-2 text-sm text-gray-400">Dashboard / Orders</p>

        <h1 className="text-2xl font-bold text-gray-900 md:text-3xl">
          Order Management
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Manage customer orders and update their status.
        </p>
      </div>

      {/* Success Message */}
      {message && (
        <div className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <span>{message}</span>

          <button onClick={() => setMessage("")} className="font-bold">
            ×
          </button>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span>{error}</span>

          <button onClick={() => setError("")} className="font-bold">
            ×
          </button>
        </div>
      )}

      {/* Search and Filters */}
      <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order number or customer..."
            className="rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
          />

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
          >
            <option value="">All Order Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
          >
            <option value="">All Payment Statuses</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            onClick={applyFilters}
            disabled={loading}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Apply Filters
          </button>

          <button
            onClick={clearFilters}
            disabled={loading}
            className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            Clear Filters
          </button>

          <button
            onClick={() => fetchOrders(currentPage)}
            disabled={loading}
            className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-5 py-4">
          <h2 className="font-semibold text-gray-800">All Orders</h2>
        </div>

        {loading ? (
          <div className="p-10 text-center text-gray-500">
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="p-10 text-center text-gray-500">No orders found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Total</th>
                  <th className="px-5 py-4">Payment</th>
                  <th className="px-5 py-4">Order Status</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4 font-semibold text-gray-800">
                      {order.order_number || `#${order.id}`}
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-800">
                        {order.user?.name || "-"}
                      </p>
                      <p className="text-xs text-gray-400">
                        {order.user?.email || ""}
                      </p>
                    </td>

                    <td className="px-5 py-4 font-medium text-gray-700">
                      {formatPrice(order.total_amount)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(
                          order.payment?.status,
                        )}`}
                      >
                        {order.payment?.status || "N/A"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <select
                        value={order.status}
                        disabled={
                          updatingId !== null ||
                          order.status === "cancelled" ||
                          order.status === "delivered"
                        }
                        onChange={(e) =>
                          confirmStatusChange(order.id, e.target.value)
                        }
                        className={`rounded-lg border-0 px-3 py-2 text-xs font-semibold outline-none ${statusClass(
                          order.status,
                        )} disabled:cursor-not-allowed disabled:opacity-60`}
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                      </select>
                    </td>

                    <td className="px-5 py-4 text-gray-500">
                      {formatDate(order.created_at)}
                    </td>

                    <td className="px-5 py-4">
                      <Link
                        to={`/orders/${order.id}`}
                        className="font-semibold text-indigo-600 hover:text-indigo-800"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && orders.length > 0 && (
          <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4">
            <p className="text-sm text-gray-500">
              Page {currentPage} of {lastPage}
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => fetchOrders(currentPage - 1)}
                disabled={currentPage <= 1 || loading}
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <button
                onClick={() => fetchOrders(currentPage + 1)}
                disabled={currentPage >= lastPage || loading}
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Order Status Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showStatusDialog}
        title="Update Order Status"
        message={`Are you sure you want to change this order status to ${selectedStatus}?`}
        confirmText="Yes, Update"
        cancelText="Cancel"
        onConfirm={handleConfirmStatusChange}
        onClose={closeStatusDialog}
        loading={updatingId !== null}
        variant="primary"
      />
    </div>
  );
}
