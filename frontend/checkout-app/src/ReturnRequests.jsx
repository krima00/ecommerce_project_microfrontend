import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getReturnRequests, cancelReturnRequest } from "./api/checkoutApi";

import { getApiErrorMessage } from "./utils/apiError";
import { useTranslation } from "react-i18next";

function ReturnRequests() {
  const { t, i18n } = useTranslation();

  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
    Accept: "application/json",
  });

  // Fetch customer return requests
  const fetchReturns = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getReturnRequests();

      setReturns(response.data.data || []);
    } catch (error) {
      console.error(error);

      setError(getApiErrorMessage(error, t("returnRequestsErrors.loadFailed")));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReturns();
  }, []);

  // Cancel return request
  const handleCancel = async (id) => {
  const confirmed = window.confirm(
    t("returnRequestsPage.confirmCancel"),
  );

  if (!confirmed) return;

  try {
    setCancellingId(id);
    setError("");
    setMessage("");

    const response = await cancelReturnRequest(id);

    setMessage(
      response.message || t("returnRequestsMessages.cancelled"),
    );

    await fetchReturns();
  } catch (error) {
    console.error(error);

    setError(
      getApiErrorMessage(
        error,
        t("returnRequestsErrors.cancelFailed"),
      ),
    );
  } finally {
    setCancellingId(null);
  }
};

  // Status styling
  const statusClass = (status) => {
    const styles = {
      pending: "bg-yellow-100 text-yellow-700",
      approved: "bg-blue-100 text-blue-700",
      rejected: "bg-red-100 text-red-700",
      received: "bg-indigo-100 text-indigo-700",
      completed: "bg-green-100 text-green-700",
      cancelled: "bg-gray-100 text-gray-700",
      processing: "bg-purple-100 text-purple-700",
      failed: "bg-red-100 text-red-700",
    };

    return styles[status] || "bg-gray-100 text-gray-700";
  };

  // Translate status
  const translateStatus = (status) => {
    const translated = t(`returnRequestsPage.status.${status}`);
    return translated === `returnRequestsPage.status.${status}`
      ? status
      : translated;
  };

  // Format price
  const formatPrice = (price) => {
    const localeMap = {
      en: "en-IN",
      hi: "hi-IN",
      gu: "gu-IN",
      mr: "mr-IN",
    };

    const language = i18n.language.split("-")[0];

    return Number(price || 0).toLocaleString(localeMap[language] || "en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  // Format date
  const formatDate = (date) => {
    if (!date) return t("returnRequestsPage.dateUnavailable");

    const localeMap = {
      en: "en-IN",
      hi: "hi-IN",
      gu: "gu-IN",
      mr: "mr-IN",
    };

    const language = i18n.language.split("-")[0];

    return new Date(date).toLocaleDateString(localeMap[language] || "en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-gray-600">{t("returnRequestsPage.loading")}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-3 py-4 sm:px-4">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="mb-4">
          <Link
            to="/orders"
            className="text-sm font-semibold text-violet-700 hover:text-violet-900"
          >
            ← {t("returnRequestsPage.backToOrders")}
          </Link>

          <h1 className="mt-3 text-xl font-bold text-gray-900">
            {t("returnRequestsPage.title")}
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            {t("returnRequestsPage.description")}
          </p>

          <button
            onClick={fetchReturns}
            className="mt-3 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
          >
            {t("returnRequestsPage.refresh")}
          </button>
        </div>

        {/* Success Message */}
        {message && (
          <div className="mb-3 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {message}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Empty State */}
        {!error && returns.length === 0 && (
          <div className="rounded-xl border border-gray-200 bg-white p-5 text-center shadow-sm">
            <h2 className="text-base font-semibold text-gray-800">
              {t("returnRequestsPage.emptyTitle")}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {t("returnRequestsPage.emptyDescription")}
            </p>

            <Link
              to="/orders"
              className="mt-3 inline-block rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700"
            >
              {t("returnRequestsPage.viewOrders")}
            </Link>
          </div>
        )}

        {/* Return Requests */}
        <div className="space-y-3">
          {returns.map((returnRequest) => (
            <div
              key={returnRequest.id}
              className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
            >
              {/* Request Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                <div>
                  <h2 className="text-sm font-bold text-gray-900">
                    {t("returnRequestsPage.returnNumber", {
                      id: returnRequest.id,
                    })}
                  </h2>

                  <p className="mt-0.5 text-xs text-gray-500">
                    {t("returnRequestsPage.order")}:{" "}
                    {returnRequest.order?.order_number || "N/A"}
                  </p>

                  <p className="mt-0.5 text-xs text-gray-400">
                    {t("returnRequestsPage.requestedOn")}{" "}
                    {formatDate(returnRequest.created_at)}
                  </p>
                </div>

                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClass(returnRequest.status)}`}
                >
                  {translateStatus(returnRequest.status)}
                </span>
              </div>

              {/* Return Reason */}
              <div className="mt-3">
                <h3 className="text-sm font-semibold text-gray-800">
                  {t("returnRequestsPage.reason")}
                </h3>

                <p className="mt-1 text-sm text-gray-600">
                  {returnRequest.reason}
                </p>
              </div>

              {/* Returned Products */}
              <div className="mt-3">
                <h3 className="mb-2 text-sm font-semibold text-gray-800">
                  {t("returnRequestsPage.returnedProducts")}
                </h3>

                <div className="space-y-2">
                  {returnRequest.items?.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap justify-between gap-2 rounded-lg bg-gray-50 p-2.5"
                    >
                      <div>
                        <p className="text-sm font-medium text-gray-800">
                          {item.product_name}
                        </p>

                        <p className="mt-0.5 text-xs text-gray-500">
                          {t("returnRequestsPage.quantity")}: {item.quantity}
                        </p>
                      </div>

                      <p className="text-sm font-semibold text-gray-800">
                        ₹{formatPrice(item.line_total)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Admin Note */}
              {returnRequest.admin_note && (
                <div className="mt-3 rounded-lg bg-blue-50 p-3">
                  <h3 className="text-sm font-semibold text-blue-800">
                    {t("returnRequestsPage.adminNote")}
                  </h3>

                  <p className="mt-1 text-sm text-blue-700">
                    {returnRequest.admin_note}
                  </p>
                </div>
              )}

              {/* Refund Tracking */}
              {returnRequest.refund && (
                <div className="mt-3 rounded-lg border border-green-200 bg-green-50 p-3">
                  <h3 className="text-sm font-semibold text-gray-800">
                    {t("returnRequestsPage.refundInformation")}
                  </h3>

                  <div className="mt-2 flex flex-wrap justify-between gap-2">
                    <span className="text-sm text-gray-600">
                      {t("returnRequestsPage.refundAmount")}
                    </span>

                    <span className="text-sm font-bold text-green-700">
                      ₹{formatPrice(returnRequest.refund.amount)}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap justify-between gap-2">
                    <span className="text-sm text-gray-600">
                      {t("returnRequestsPage.refundStatus")}
                    </span>

                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClass(returnRequest.refund.status)}`}
                    >
                      {translateStatus(returnRequest.refund.status)}
                    </span>
                  </div>

                  {returnRequest.refund.refund_method && (
                    <div className="mt-2 flex flex-wrap justify-between gap-2">
                      <span className="text-sm text-gray-600">
                        {t("returnRequestsPage.refundMethod")}
                      </span>

                      <span className="text-sm font-medium text-gray-800">
                        {returnRequest.refund.refund_method}
                      </span>
                    </div>
                  )}

                  {returnRequest.refund.transaction_reference && (
                    <div className="mt-2 flex flex-wrap justify-between gap-2">
                      <span className="text-sm text-gray-600">
                        {t("returnRequestsPage.transactionReference")}
                      </span>

                      <span className="max-w-full break-all text-sm font-medium text-gray-800">
                        {returnRequest.refund.transaction_reference}
                      </span>
                    </div>
                  )}

                  {returnRequest.refund.processed_at && (
                    <div className="mt-2 flex flex-wrap justify-between gap-2">
                      <span className="text-sm text-gray-600">
                        {t("returnRequestsPage.processedDate")}
                      </span>

                      <span className="text-sm font-medium text-gray-800">
                        {formatDate(returnRequest.refund.processed_at)}
                      </span>
                    </div>
                  )}

                  <div className="mt-3 border-t border-green-200 pt-2">
                    {returnRequest.refund.status === "completed" ? (
                      <p className="text-sm font-medium text-green-700">
                        ✓ {t("returnRequestsPage.refundCompleted")}
                      </p>
                    ) : returnRequest.refund.status === "failed" ? (
                      <p className="text-sm font-medium text-red-700">
                        {t("returnRequestsPage.refundFailed")}
                      </p>
                    ) : (
                      <p className="text-sm text-gray-600">
                        {t("returnRequestsPage.refundPending")}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
                <Link
                  to={`/orders/${returnRequest.order_id}`}
                  className="text-sm font-semibold text-violet-700 hover:text-violet-900"
                >
                  {t("returnRequestsPage.viewOriginalOrder")} →
                </Link>

                {/* Cancel Button - Only Pending */}
                {returnRequest.status === "pending" && (
                  <button
                    onClick={() => handleCancel(returnRequest.id)}
                    disabled={cancellingId !== null}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {cancellingId === returnRequest.id
                      ? t("returnRequestsPage.cancelling")
                      : t("returnRequestsPage.cancelRequest")}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ReturnRequests;
