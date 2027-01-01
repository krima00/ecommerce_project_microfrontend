import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import ConfirmDialog from "../../shared/ConfirmDialog";

const API_URL = "http://127.0.0.1:8000/api";

const allowedStatuses = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

const allowedPaymentStatuses = ["pending", "paid", "cancelled"];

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

  const [showStatusDialog, setShowStatusDialog] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState("");

  const isMounted = useRef(false);
  const requestController = useRef(null);
  const requestId = useRef(0);
  const updatingRef = useRef(false);

  const getHeaders = () => {
    const token = localStorage.getItem("auth_token");

    return {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    };
  };

  const formatPrice = (price) => {
    const amount = Number(price);

    return (Number.isFinite(amount) && amount >= 0 ? amount : 0).toLocaleString(
      "en-IN",
      {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
      },
    );
  };

  const formatDate = (date) => {
    if (!date) return "-";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "-";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const statusClass = (orderStatus) => {
    const colors = {
      pending: "bg-amber-100 text-amber-700",
      confirmed: "bg-blue-100 text-blue-700",
      processing: "bg-indigo-100 text-indigo-700",
      shipped: "bg-purple-100 text-purple-700",
      delivered: "bg-green-100 text-green-700",
      cancelled: "bg-red-100 text-red-700",
      paid: "bg-green-100 text-green-700",
    };

    return (
      colors[String(orderStatus || "").toLowerCase()] ||
      "bg-gray-100 text-gray-700"
    );
  };

  // Fetch orders
  const fetchOrders = async (
    page = 1,
    filters = { search, status, paymentStatus },
  ) => {
    const token = localStorage.getItem("auth_token");

    if (!token) {
      setError("Authentication required. Please log in again.");
      setLoading(false);
      return false;
    }

    const pageNumber = Number(page);

    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
      setError("Invalid page number.");
      return false;
    }

    // Validate filters
    if (filters.status && !allowedStatuses.includes(filters.status)) {
      setError("Invalid order status filter.");
      return false;
    }

    if (
      filters.paymentStatus &&
      !allowedPaymentStatuses.includes(filters.paymentStatus)
    ) {
      setError("Invalid payment status filter.");
      return false;
    }

    // Cancel the previous list request.
    requestController.current?.abort();

    const controller = new AbortController();
    requestController.current = controller;

    const currentRequestId = ++requestId.current;

    try {
      setLoading(true);
      setError("");

      const response = await axios.get(`${API_URL}/admin/orders`, {
        headers: getHeaders(),
        signal: controller.signal,
        params: {
          search: filters.search.trim(),
          status: filters.status,
          payment_status: filters.paymentStatus,
          page: pageNumber,
        },
      });

      const result = response.data?.data;

      if (!result || !Array.isArray(result.data)) {
        throw new Error("Invalid orders response received from server.");
      }

      const responseCurrentPage = Number(result.current_page);
      const responseLastPage = Number(result.last_page);

      if (
        !Number.isInteger(responseCurrentPage) ||
        responseCurrentPage < 1 ||
        !Number.isInteger(responseLastPage) ||
        responseLastPage < 1
      ) {
        throw new Error("Invalid pagination data received from server.");
      }

      if (!isMounted.current || currentRequestId !== requestId.current) {
        return false;
      }

      setOrders(result.data);
      setCurrentPage(responseCurrentPage);
      setLastPage(responseLastPage);

      return true;
    } catch (error) {
      if (axios.isCancel(error)) {
        return false;
      }

      console.error("Orders fetch error:", error);

      if (isMounted.current && currentRequestId === requestId.current) {
        setError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load orders.",
        );
      }

      return false;
    } finally {
      if (currentRequestId === requestId.current) {
        if (isMounted.current) {
          setLoading(false);
        }

        requestController.current = null;
      }
    }
  };

  useEffect(() => {
    isMounted.current = true;

    fetchOrders(1);

    return () => {
      isMounted.current = false;
      requestController.current?.abort();
    };
  }, []);

  // Apply filters
  const applyFilters = () => {
    if (search.length > 100) {
      setError("Search cannot contain more than 100 characters.");
      return;
    }

    if (loading || updatingRef.current) return;

    setCurrentPage(1);

    fetchOrders(1, {
      search,
      status,
      paymentStatus,
    });
  };

  // Clear filters
  const clearFilters = () => {
    if (loading || updatingRef.current) return;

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
    const validId = Number(orderId);

    if (!Number.isInteger(validId) || validId <= 0) {
      setError("Invalid order selected.");
      return;
    }

    if (!allowedStatuses.includes(newStatus)) {
      setError("Invalid order status selected.");
      return;
    }

    const order = orders.find((item) => Number(item.id) === validId);

    if (!order) {
      setError("Selected order could not be found.");
      return;
    }

    if (order.status === "cancelled" || order.status === "delivered") {
      setError("This order status cannot be changed.");
      return;
    }

    if (order.status === newStatus) return;

    setError("");
    setMessage("");
    setSelectedOrderId(validId);
    setSelectedStatus(newStatus);
    setShowStatusDialog(true);
  };

  // Update order status
  const updateStatus = async (orderId, newStatus) => {
    if (updatingRef.current) return false;

    const validId = Number(orderId);

    if (!Number.isInteger(validId) || validId <= 0) {
      setError("Invalid order ID.");
      return false;
    }

    if (!allowedStatuses.includes(newStatus)) {
      setError("Invalid order status.");
      return false;
    }

    const token = localStorage.getItem("auth_token");

    if (!token) {
      setError("Authentication required. Please log in again.");
      return false;
    }

    updatingRef.current = true;

    try {
      setUpdatingId(validId);
      setError("");
      setMessage("");

      await axios.put(
        `${API_URL}/admin/orders/${validId}/status`,
        { status: newStatus },
        { headers: getHeaders() },
      );

      if (!isMounted.current) return false;

      setMessage("Order status updated successfully.");

      await fetchOrders(currentPage, {
        search,
        status,
        paymentStatus,
      });

      return true;
    } catch (error) {
      console.error("Order status update error:", error);

      if (isMounted.current) {
        setError(
          error.response?.data?.message || "Unable to update order status.",
        );
      }

      return false;
    } finally {
      updatingRef.current = false;

      if (isMounted.current) {
        setUpdatingId(null);
      }
    }
  };

  // Confirm status change
  const handleConfirmStatusChange = async () => {
    if (selectedOrderId === null || !selectedStatus || updatingRef.current) {
      return;
    }

    const success = await updateStatus(selectedOrderId, selectedStatus);

    if (success && isMounted.current) {
      setShowStatusDialog(false);
      setSelectedOrderId(null);
      setSelectedStatus("");
    }
  };

  // Close confirmation dialog
  const closeStatusDialog = () => {
    if (updatingRef.current) return;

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
            maxLength={100}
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
            disabled={loading || updatingId !== null}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Apply Filters
          </button>

          <button
            onClick={clearFilters}
            disabled={loading || updatingId !== null}
            className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            Clear Filters
          </button>

          <button
            onClick={() =>
              fetchOrders(currentPage, {
                search,
                status,
                paymentStatus,
              })
            }
            disabled={loading || updatingId !== null}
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
                {orders.map((order, index) => (
                  <tr key={order.id ?? index} className="hover:bg-gray-50">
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
                        value={order.status || ""}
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
                onClick={() =>
                  fetchOrders(currentPage - 1, {
                    search,
                    status,
                    paymentStatus,
                  })
                }
                disabled={currentPage <= 1 || loading}
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <button
                onClick={() =>
                  fetchOrders(currentPage + 1, {
                    search,
                    status,
                    paymentStatus,
                  })
                }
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
