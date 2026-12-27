import { useEffect, useState } from "react";
import axios from "axios";
import ConfirmDialog from "../../shared/ConfirmDialog";

const API_URL = "http://127.0.0.1:8000/api";

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  const [showPaidDialog, setShowPaidDialog] = useState(false);
  const [selectedPaymentId, setSelectedPaymentId] = useState(null);
  const [updatingPayment, setUpdatingPayment] = useState(false);

  const fetchPayments = async (currentPage = 1) => {
    try {
      setLoading(true);
      setMessage("");

      const token = localStorage.getItem("auth_token");

      const response = await axios.get(`${API_URL}/admin/payments`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: {
          search,
          status,
          page: currentPage,
        },
      });

      const result = response.data.data;

      setPayments(result.data || []);
      setPage(result.current_page || 1);
      setLastPage(result.last_page || 1);
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to load payments.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments(1);
  }, [search, status]);

  // Open confirmation dialog before marking payment as paid
  const confirmMarkAsPaid = (paymentId) => {
    setSelectedPaymentId(paymentId);
    setShowPaidDialog(true);
  };

  // Mark payment as paid after confirmation
  const markAsPaid = async () => {
    try {
      setUpdatingPayment(true);
      const token = localStorage.getItem("auth_token");

      await axios.put(
        `${API_URL}/admin/payments/${selectedPaymentId}/mark-paid`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      setShowPaidDialog(false);
      setSelectedPaymentId(null);
      setMessage("Payment marked as paid successfully.");
      setMessageType("success");

      await fetchPayments(page);
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to update payment.");
      setMessageType("error");
    } finally {
      setUpdatingPayment(false);
    }
  };

  const formatAmount = (amount) =>
    Number(amount || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
    });

  const getStatusStyle = (paymentStatus) => {
    switch (paymentStatus) {
      case "paid":
        return "bg-green-100 text-green-700";
      case "pending":
        return "bg-amber-100 text-amber-700";
      case "cancelled":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  const paidCount = payments.filter(
    (payment) => payment.payment_status === "paid",
  ).length;

  const pendingCount = payments.filter(
    (payment) => payment.payment_status === "pending",
  ).length;

  const cancelledCount = payments.filter(
    (payment) => payment.payment_status === "cancelled",
  ).length;

  const totalAmount = payments.reduce(
    (total, payment) => total + Number(payment.total_amount || 0),
    0,
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-sm text-gray-400 mb-1">Dashboard / Payments</p>

          <h1 className="text-2xl font-bold text-gray-800">
            Payment Management
          </h1>

          <p className="text-gray-500 mt-1 text-sm">
            Manage customer payments and COD transactions.
          </p>
        </div>

        <button
          onClick={() => fetchPayments(page)}
          disabled={loading}
          className="px-4 py-2.5 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 text-sm font-medium disabled:opacity-50"
        >
          ↻ Refresh
        </button>
      </div>

      {/* Message */}
      {message && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between ${
            messageType === "error"
              ? "bg-red-50 text-red-700 border border-red-100"
              : "bg-green-50 text-green-700 border border-green-100"
          }`}
        >
          <span className="text-sm">{message}</span>

          <button onClick={() => setMessage("")} className="font-bold ml-3">
            ×
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex justify-between items-center">
            <p className="text-sm text-gray-500">Total Amount</p>
            <span className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-xl">
              ₹
            </span>
          </div>

          <h2 className="text-2xl font-bold text-gray-800 mt-3">
            {formatAmount(totalAmount)}
          </h2>

          <p className="text-xs text-gray-400 mt-2">Current page payments</p>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex justify-between items-center">
            <p className="text-sm text-gray-500">Paid Payments</p>
            <span className="w-10 h-10 rounded-lg bg-green-50 text-green-600 flex items-center justify-center">
              ✓
            </span>
          </div>

          <h2 className="text-2xl font-bold text-green-600 mt-3">
            {paidCount}
          </h2>

          <p className="text-xs text-gray-400 mt-2">Current page</p>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex justify-between items-center">
            <p className="text-sm text-gray-500">Pending Payments</p>
            <span className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              ◷
            </span>
          </div>

          <h2 className="text-2xl font-bold text-amber-600 mt-3">
            {pendingCount}
          </h2>

          <p className="text-xs text-gray-400 mt-2">Current page</p>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex justify-between items-center">
            <p className="text-sm text-gray-500">Cancelled Payments</p>
            <span className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
              ×
            </span>
          </div>

          <h2 className="text-2xl font-bold text-red-600 mt-3">
            {cancelledCount}
          </h2>

          <p className="text-xs text-gray-400 mt-2">Current page</p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-600 mb-2">
              Search Payments
            </label>

            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                ⌕
              </span>

              <input
                type="text"
                placeholder="Search by order number..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full border border-gray-200 rounded-lg pl-10 pr-4 py-2.5 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="w-full md:w-56">
            <label className="block text-sm font-medium text-gray-600 mb-2">
              Payment Status
            </label>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-indigo-100"
            >
              <option value="">All Payments</option>
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-5 border-b border-gray-100">
          <h2 className="font-semibold text-gray-800">Payment Transactions</h2>

          <p className="text-sm text-gray-400 mt-1">
            View and manage customer payment records.
          </p>
        </div>

        {loading ? (
          <div className="p-12 text-center text-gray-500">
            Loading payments...
          </div>
        ) : payments.length === 0 ? (
          <div className="p-12 text-center">
            <div className="text-4xl mb-3">₹</div>
            <h3 className="font-semibold text-gray-700">No payments found</h3>
            <p className="text-sm text-gray-400 mt-1">
              Try changing your search or payment status filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Method</th>
                  <th className="px-5 py-4">Amount</th>
                  <th className="px-5 py-4">Payment Status</th>
                  <th className="px-5 py-4">Order Status</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {payments.map((payment) => {
                  const order = payment.order;
                  const customer = order?.user;

                  return (
                    <tr
                      key={payment.id}
                      className="hover:bg-gray-50 transition"
                    >
                      <td className="px-5 py-4">
                        <span className="font-semibold text-indigo-600">
                          {order?.order_number || "-"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-gray-800">
                          {customer?.name || "-"}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {customer?.email || ""}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span className="text-sm font-medium text-gray-600 uppercase">
                          {payment.payment_method || "-"}
                        </span>
                      </td>

                      <td className="px-5 py-4 font-semibold text-gray-800">
                        {formatAmount(payment.total_amount)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${getStatusStyle(payment.payment_status)}`}
                        >
                          {payment.payment_status || "unknown"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span className="text-sm text-gray-600 capitalize">
                          {order?.status || "-"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        {payment.payment_status === "pending" &&
                        order?.status === "delivered" ? (
                          <button
                            onClick={() => confirmMarkAsPaid(payment.id)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap"
                          >
                            Mark as Paid
                          </button>
                        ) : (
                          <span className="text-gray-300 text-sm">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {!loading && lastPage > 1 && (
        <div className="bg-white rounded-xl border border-gray-100 p-4 flex flex-col sm:flex-row justify-between items-center gap-3">
          <p className="text-sm text-gray-500">
            Page <span className="font-semibold text-gray-800">{page}</span> of{" "}
            <span className="font-semibold text-gray-800">{lastPage}</span>
          </p>

          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => fetchPayments(page - 1)}
              className="px-4 py-2 border border-gray-200 rounded-lg text-sm disabled:opacity-40 hover:bg-gray-50"
            >
              Previous
            </button>

            <button
              disabled={page >= lastPage}
              onClick={() => fetchPayments(page + 1)}
              className="px-4 py-2 border border-gray-200 rounded-lg text-sm disabled:opacity-40 hover:bg-gray-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Mark as Paid Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showPaidDialog}
        title="Confirm Payment"
        message="Are you sure you have collected the cash and want to mark this payment as paid?"
        confirmText="Mark as Paid"
        cancelText="Cancel"
        onConfirm={markAsPaid}
        onClose={() => {
          if (!updatingPayment) {
            setShowPaidDialog(false);
            setSelectedPaymentId(null);
          }
        }}
        loading={updatingPayment}
        variant="primary"
      />
    </div>
  );
}
