import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "http://127.0.0.1:8000/api";

export default function ReturnRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  const [updatingId, setUpdatingId] = useState(null);

  const [selectedRequest, setSelectedRequest] = useState(null);
  const [selectedAction, setSelectedAction] = useState("");
  const [adminNote, setAdminNote] = useState("");

  const [refundMethod, setRefundMethod] = useState("UPI");
  const [transactionReference, setTransactionReference] = useState("");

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

  // Status styling
  const statusClass = (status) => {
    switch (status) {
      case "pending":
        return "bg-amber-100 text-amber-700";
      case "approved":
        return "bg-blue-100 text-blue-700";
      case "rejected":
        return "bg-red-100 text-red-700";
      case "received":
        return "bg-indigo-100 text-indigo-700";
      case "completed":
        return "bg-green-100 text-green-700";
      case "cancelled":
        return "bg-gray-100 text-gray-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  // Fetch return requests
  const fetchRequests = async (page = 1) => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(`${API_URL}/admin/return-requests`, {
        headers: getHeaders(),
        params: { page },
      });

      const result = response.data.data;

      setRequests(result.data || []);
      setCurrentPage(result.current_page || 1);
      setLastPage(result.last_page || 1);
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to load return requests.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests(1);
  }, []);

  // Open action modal
  const openActionModal = (request, action) => {
    setSelectedRequest(request);
    setSelectedAction(action);
    setAdminNote("");
    setRefundMethod("UPI");
    setTransactionReference("");
    setError("");
  };

  // Close modal
  const closeActionModal = () => {
    if (updatingId !== null) return;

    setSelectedRequest(null);
    setSelectedAction("");
    setAdminNote("");
    setTransactionReference("");
  };

  // Approve, reject, receive or process refund
  const handleAction = async () => {
    if (!selectedRequest) return;

    if (selectedAction === "reject" && !adminNote.trim()) {
      setError("Please enter a reason for rejecting this request.");
      return;
    }

    if (selectedAction === "process-refund" && !transactionReference.trim()) {
      setError("Please enter the transaction reference.");
      return;
    }

    try {
      setUpdatingId(selectedRequest.id);
      setError("");
      setMessage("");

      let endpoint = "";
      let payload = {};

      if (selectedAction === "approve") {
        endpoint = "approve";
        payload = {
          admin_note: adminNote.trim() || "Return request approved.",
        };
      } else if (selectedAction === "reject") {
        endpoint = "reject";
        payload = {
          admin_note: adminNote.trim(),
        };
      } else if (selectedAction === "received") {
        endpoint = "received";
        payload = {
          admin_note: adminNote.trim(),
        };
      } else if (selectedAction === "process-refund") {
        endpoint = "process-refund";
        payload = {
          refund_method: refundMethod,
          transaction_reference: transactionReference.trim(),
        };
      }

      await axios.post(
        `${API_URL}/admin/return-requests/${selectedRequest.id}/${endpoint}`,
        payload,
        {
          headers: getHeaders(),
        },
      );

      const successMessages = {
        approve: "Return request approved successfully.",
        reject: "Return request rejected successfully.",
        received: "Returned products marked as received successfully.",
        "process-refund": "Refund processed successfully.",
      };

      setMessage(successMessages[selectedAction]);

      setSelectedRequest(null);
      setSelectedAction("");
      setAdminNote("");
      setTransactionReference("");

      await fetchRequests(currentPage);
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to update return request.",
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="min-h-screen space-y-6 bg-gray-50/70 p-4 md:p-7">
      {/* Header */}
      <div>
        <p className="mb-2 text-sm text-gray-400">
          Dashboard / Return Requests
        </p>

        <h1 className="text-2xl font-bold text-gray-900 md:text-3xl">
          Return Management
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Review customer return requests and manage refunds.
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

      {/* Refresh */}
      <div className="flex justify-end">
        <button
          onClick={() => fetchRequests(currentPage)}
          disabled={loading}
          className="rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
        >
          Refresh
        </button>
      </div>

      {/* Requests Table */}
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-5 py-4">
          <h2 className="font-semibold text-gray-800">All Return Requests</h2>
        </div>

        {loading ? (
          <div className="p-10 text-center text-gray-500">
            Loading return requests...
          </div>
        ) : requests.length === 0 ? (
          <div className="p-10 text-center text-gray-500">
            No return requests found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4">Request</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Products</th>
                  <th className="px-5 py-4">Reason</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Refund Details</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {requests.map((request) => (
                  <tr key={request.id} className="align-top hover:bg-gray-50">
                    <td className="px-5 py-4 font-semibold text-gray-800">
                      #{request.id}
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-800">
                        {request.user?.name || "-"}
                      </p>

                      <p className="text-xs text-gray-400">
                        {request.user?.email || ""}
                      </p>
                    </td>

                    <td className="px-5 py-4 font-medium text-gray-700">
                      {request.order?.order_number || `#${request.order_id}`}
                    </td>

                    <td className="px-5 py-4">
                      {request.items?.map((item) => (
                        <div key={item.id} className="mb-2">
                          <p className="font-medium text-gray-800">
                            {item.product_name}
                          </p>

                          <p className="text-xs text-gray-500">
                            Qty: {item.quantity}
                          </p>

                          <p className="text-xs text-gray-500">
                            {formatPrice(item.line_total)}
                          </p>
                        </div>
                      ))}

                      <p className="mt-2 font-semibold text-indigo-700">
                        Total:{" "}
                        {formatPrice(
                          request.items?.reduce(
                            (total, item) =>
                              total + Number(item.line_total || 0),
                            0,
                          ),
                        )}
                      </p>
                    </td>

                    <td className="max-w-48 px-5 py-4 text-gray-600">
                      {request.reason}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(
                          request.status,
                        )}`}
                      >
                        {request.status}
                      </span>

                      {request.admin_note && (
                        <p className="mt-2 max-w-48 text-xs text-gray-500">
                          Note: {request.admin_note}
                        </p>
                      )}
                    </td>

                    {/* Refund Details */}
                    <td className="px-5 py-4">
                      {request.refund ? (
                        <div className="space-y-1">
                          <p className="font-semibold text-indigo-700">
                            {formatPrice(request.refund.amount)}
                          </p>

                          <span
                            className={`inline-block rounded-full px-2 py-1 text-xs font-semibold ${statusClass(
                              request.refund.status,
                            )}`}
                          >
                            {request.refund.status}
                          </span>

                          {request.refund.refund_method && (
                            <p className="text-xs text-gray-500">
                              Method: {request.refund.refund_method}
                            </p>
                          )}

                          {request.refund.transaction_reference && (
                            <p className="max-w-44 break-all text-xs text-gray-500">
                              Reference: {request.refund.transaction_reference}
                            </p>
                          )}

                          {request.refund.processed_at && (
                            <p className="text-xs text-gray-500">
                              Processed:{" "}
                              {formatDate(request.refund.processed_at)}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">No refund</span>
                      )}
                    </td>

                    <td className="px-5 py-4 text-gray-500">
                      {formatDate(request.created_at)}
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4">
                      {request.status === "pending" ? (
                        <div className="flex flex-col gap-2">
                          <button
                            onClick={() => openActionModal(request, "approve")}
                            disabled={updatingId !== null}
                            className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                          >
                            Approve
                          </button>

                          <button
                            onClick={() => openActionModal(request, "reject")}
                            disabled={updatingId !== null}
                            className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </div>
                      ) : request.status === "approved" ? (
                        <button
                          onClick={() => openActionModal(request, "received")}
                          disabled={updatingId !== null}
                          className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          Mark as Received
                        </button>
                      ) : request.status === "received" &&
                        request.refund?.status === "pending" ? (
                        <button
                          onClick={() =>
                            openActionModal(request, "process-refund")
                          }
                          disabled={updatingId !== null}
                          className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                        >
                          Process Refund
                        </button>
                      ) : (
                        <span className="text-xs text-gray-400">
                          No action available
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && requests.length > 0 && (
          <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4">
            <p className="text-sm text-gray-500">
              Page {currentPage} of {lastPage}
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => fetchRequests(currentPage - 1)}
                disabled={currentPage <= 1 || loading}
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40"
              >
                Previous
              </button>

              <button
                onClick={() => fetchRequests(currentPage + 1)}
                disabled={currentPage >= lastPage || loading}
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Action Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-gray-900">
              {selectedAction === "approve"
                ? "Approve Return Request"
                : selectedAction === "reject"
                  ? "Reject Return Request"
                  : selectedAction === "received"
                    ? "Mark Products as Received"
                    : "Process Customer Refund"}
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Request #{selectedRequest.id}
            </p>

            {/* Refund Form */}
            {selectedAction === "process-refund" ? (
              <>
                <div className="mt-5 rounded-lg bg-indigo-50 p-4">
                  <p className="text-sm text-gray-600">Refund Amount</p>

                  <p className="mt-1 text-xl font-bold text-indigo-700">
                    {formatPrice(selectedRequest.refund?.amount)}
                  </p>
                </div>

                <label className="mt-5 block text-sm font-semibold text-gray-700">
                  Refund Method
                </label>

                <select
                  value={refundMethod}
                  onChange={(e) => setRefundMethod(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-gray-200 p-3 text-sm outline-none focus:border-indigo-500"
                >
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Original Payment Method">
                    Original Payment Method
                  </option>
                  <option value="Other">Other</option>
                </select>

                <label className="mt-5 block text-sm font-semibold text-gray-700">
                  Transaction Reference
                  <span className="text-red-500"> *</span>
                </label>

                <input
                  type="text"
                  value={transactionReference}
                  onChange={(e) => setTransactionReference(e.target.value)}
                  placeholder="Enter transaction reference"
                  className="mt-2 w-full rounded-lg border border-gray-200 p-3 text-sm outline-none focus:border-indigo-500"
                />
              </>
            ) : (
              <>
                <label className="mt-5 block text-sm font-semibold text-gray-700">
                  {selectedAction === "received"
                    ? "Inspection Note"
                    : "Admin Note"}

                  {selectedAction === "reject" && (
                    <span className="text-red-500"> *</span>
                  )}
                </label>

                <textarea
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  rows="4"
                  placeholder={
                    selectedAction === "approve"
                      ? "Enter approval note (optional)"
                      : selectedAction === "reject"
                        ? "Enter reason for rejection"
                        : "Enter product inspection details (optional)"
                  }
                  className="mt-2 w-full rounded-lg border border-gray-200 p-3 text-sm outline-none focus:border-indigo-500"
                />
              </>
            )}

            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={closeActionModal}
                disabled={updatingId !== null}
                className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                onClick={handleAction}
                disabled={updatingId !== null}
                className={`rounded-lg px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 ${
                  selectedAction === "approve"
                    ? "bg-green-600 hover:bg-green-700"
                    : selectedAction === "reject"
                      ? "bg-red-600 hover:bg-red-700"
                      : selectedAction === "received"
                        ? "bg-indigo-600 hover:bg-indigo-700"
                        : "bg-green-600 hover:bg-green-700"
                }`}
              >
                {updatingId !== null
                  ? "Processing..."
                  : selectedAction === "approve"
                    ? "Confirm Approval"
                    : selectedAction === "reject"
                      ? "Confirm Rejection"
                      : selectedAction === "received"
                        ? "Confirm Received"
                        : "Confirm Refund"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
