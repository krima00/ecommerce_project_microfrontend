import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { getOrders } from "./api/checkoutApi";
import { getApiErrorMessage } from "./utils/apiError";

function Orders() {
  const { t, i18n } = useTranslation();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();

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
    if (!date) return t("ordersPage.dateUnavailable");

    return new Date(date).toLocaleDateString(currentLocale, {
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
    };

    return styles[status] || "bg-gray-100 text-gray-700";
  };

  const fetchOrders = async () => {
    try {
      setError("");

      const response = await getOrders();

      const result = response.data;
      const orderList = Array.isArray(result) ? result : result?.data || [];

      setOrders(orderList);
    } catch (error) {
      console.error(error);

      setError(getApiErrorMessage(error, t("ordersErrors.loadFailed")));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-violet-200 border-t-violet-700" />
          <p className="text-gray-600">{t("ordersPage.loading")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-violet-600">
              {t("ordersPage.shopping")}
            </p>

            <h1 className="mt-2 text-3xl font-bold text-gray-900">
              {t("ordersPage.title")}
            </h1>

            <p className="mt-2 text-gray-500">{t("ordersPage.description")}</p>
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}

            <button
              onClick={fetchOrders}
              className="ml-3 font-semibold underline"
            >
              {t("ordersPage.retry")}
            </button>
          </div>
        )}

        <section>
          <h2 className="mb-5 text-xl font-bold text-gray-900">
            {t("ordersPage.allOrders", { count: orders.length })}
          </h2>

          {orders.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-sm">
              <div className="text-5xl">📦</div>

              <h2 className="mt-4 text-xl font-bold text-gray-900">
                {t("ordersPage.emptyTitle")}
              </h2>

              <p className="mt-2 text-gray-500">
                {t("ordersPage.emptyDescription")}
              </p>

              <Link
                to="/products"
                className="mt-6 inline-block rounded-xl bg-violet-700 px-6 py-3 font-semibold text-white hover:bg-violet-800"
              >
                {t("ordersPage.startShopping")}
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="font-bold text-gray-900">
                        {order.order_number}
                      </h3>

                      <p className="mt-1 text-sm text-gray-500">
                        {t("ordersPage.placedOn")}{" "}
                        {formatDate(order.created_at)}
                      </p>

                      <p className="mt-2 text-sm text-gray-500">
                        {t("ordersPage.products", {
                          count: order.items?.length || 0,
                        })}
                      </p>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="text-lg font-bold text-gray-900">
                        ₹{formatPrice(order.total_amount)}
                      </p>

                      <span
                        className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClass(order.status)}`}
                      >
                        {t(`ordersPage.status.${order.status}`, {
                          defaultValue: order.status,
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                    <p className="text-sm text-gray-500">
                      {t("ordersPage.payment")}:{" "}
                      <span className="font-medium uppercase text-gray-700">
                        {order.payment?.payment_method || "COD"}
                      </span>
                    </p>

                    <button
                      onClick={() => navigate(`/orders/${order.id}`)}
                      className="font-semibold text-violet-700 hover:text-violet-900"
                    >
                      {t("ordersPage.viewDetails")} →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default Orders;
