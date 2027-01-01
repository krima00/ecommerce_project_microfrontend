import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getPaymentHistory, getOrderReceipt } from "./api/checkoutApi";

import { getApiErrorMessage } from "./utils/apiError";

function PaymentHistory() {
  const { t, i18n } = useTranslation();

  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadingId, setDownloadingId] = useState(null);

  // Language-specific formatting
  const localeMap = {
    en: "en-IN",
    hi: "hi-IN",
    gu: "gu-IN",
    mr: "mr-IN",
  };

  const currentLocale = localeMap[i18n.resolvedLanguage] || "en-IN";

  const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
    Accept: "application/json",
  });

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString(currentLocale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const formatDate = (date) => {
    if (!date) return t("paymentHistory.dateUnavailable");

    return new Date(date).toLocaleDateString(currentLocale, {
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

  // Fetch customer payment history
  const fetchPayments = async () => {
    try {
      setError("");

      const response = await getPaymentHistory();

      const result = response.data;
      const orders = Array.isArray(result) ? result : result?.data || [];

      setPayments(orders.filter((order) => order.payment));
    } catch (error) {
      console.error(error);

      setError(getApiErrorMessage(error, t("paymentHistory.loadFailed")));
    } finally {
      setLoading(false);
    }
  };

  // Download payment receipt PDF
  const downloadReceipt = async (orderId) => {
    try {
      setDownloadingId(orderId);

      const response = await getOrderReceipt(orderId);

      const pdfBlob = new Blob([response.data], {
        type: "application/pdf",
      });

      const downloadUrl = window.URL.createObjectURL(pdfBlob);

      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = `receipt-${orderId}.pdf`;

      document.body.appendChild(link);
      link.click();

      link.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      console.error("Receipt download error:", error);

      let message = t("paymentHistory.downloadFailed");

      if (error.response?.data instanceof Blob) {
        try {
          const errorData = JSON.parse(await error.response.data.text());

          message = errorData.message || message;
        } catch {
          // Keep default error message
        }
      } else {
        message = getApiErrorMessage(error, t("paymentHistory.downloadFailed"));
      }

      alert(message);
    } finally {
      setDownloadingId(null);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-gray-600">{t("paymentHistory.loading")}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        {/* Heading */}
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-violet-600">
            {t("paymentHistory.transactions")}
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            {t("paymentHistory.title")}
          </h1>

          <p className="mt-2 text-gray-500">
            {t("paymentHistory.description")}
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
              {t("paymentHistory.retry")}
            </button>
          </div>
        )}

        {/* Payment Records */}
        {payments.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-sm">
            <div className="text-5xl">💳</div>

            <h2 className="mt-4 text-xl font-bold text-gray-900">
              {t("paymentHistory.emptyTitle")}
            </h2>

            <p className="mt-2 text-gray-500">
              {t("paymentHistory.emptyDescription")}
            </p>

            <Link
              to="/products"
              className="mt-6 inline-block rounded-xl bg-violet-700 px-6 py-3 font-semibold text-white hover:bg-violet-800"
            >
              {t("paymentHistory.startShopping")}
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-100 p-5">
              <h2 className="font-bold text-gray-900">
                {t("paymentHistory.allTransactions", {
                  count: payments.length,
                })}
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
                    {/* Order Information */}
                    <div>
                      <Link
                        to={`/orders/${order.id}`}
                        className="font-bold text-violet-700 hover:text-violet-900"
                      >
                        {order.order_number}
                      </Link>

                      <p className="mt-1 text-sm text-gray-500">
                        {t("paymentHistory.orderDate")}:{" "}
                        {formatDate(order.created_at)}
                      </p>

                      <p className="mt-2 text-sm text-gray-600">
                        {t("paymentHistory.paymentMethod")}:{" "}
                        <span className="font-semibold uppercase text-gray-900">
                          {order.payment.payment_method || "COD"}
                        </span>
                      </p>
                    </div>

                    {/* Payment Information */}
                    <div className="sm:text-right">
                      <p className="text-lg font-bold text-gray-900">
                        ₹{formatPrice(order.total_amount)}
                      </p>

                      <span
                        className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${paymentStatusClass(status)}`}
                      >
                        {t(`paymentHistory.status.${status}`, {
                          defaultValue: status,
                        })}
                      </span>

                      <p className="mt-2 text-xs text-gray-500">
                        {status === "paid"
                          ? t("paymentHistory.paidMessage")
                          : status === "cancelled"
                            ? t("paymentHistory.cancelledMessage")
                            : t("paymentHistory.pendingMessage")}
                      </p>

                      {/* Download Receipt Button */}
                      {status === "paid" && (
                        <button
                          type="button"
                          onClick={() => downloadReceipt(order.id)}
                          disabled={downloadingId === order.id}
                          className="mt-3 inline-flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {downloadingId === order.id ? (
                            <>
                              <span className="animate-spin">⏳</span>
                              {t("paymentHistory.downloading")}
                            </>
                          ) : (
                            <>
                              <span>📄</span>
                              {t("paymentHistory.downloadReceipt")}
                            </>
                          )}
                        </button>
                      )}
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
