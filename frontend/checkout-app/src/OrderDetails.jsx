import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  getOrderById,
  getOrderReviews,
  createProductReview,
  updateProductReview,
  cancelOrder as cancelOrderRequest,
} from "./api/checkoutApi";

import { getApiErrorMessage } from "./utils/apiError";
import ConfirmDialog from "../../shared/ConfirmDialog";
import OrderTimeline from "./components/OrderTimeline";
import ReturnRequestForm from "./components/ReturnRequestForm";

function OrderDetails() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Product review states
  const [reviews, setReviews] = useState({});
  const [reviewLoading, setReviewLoading] = useState({});
  const [reviewMessages, setReviewMessages] = useState({});
  const [editingReviews, setEditingReviews] = useState({});

  // Language-specific date and number formatting
  const localeMap = {
    en: "en-IN",
    hi: "hi-IN",
    gu: "gu-IN",
    mr: "mr-IN",
  };

  const currentLocale = localeMap[i18n.resolvedLanguage] || "en-IN";

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString(currentLocale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const formatDate = (date) => {
    if (!date) return t("orderDetails.dateUnavailable");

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
      paid: "bg-green-100 text-green-700",
    };

    return styles[status] || "bg-gray-100 text-gray-700";
  };

  // Fetch order and previously submitted reviews

  const fetchOrder = async () => {
    try {
      setError("");

      const response = await getOrderById(id);
      const orderData = response.data;

      setOrder(orderData);

      if (orderData.status === "delivered") {
        try {
          const reviewResponse = await getOrderReviews(id);

          const existingReviews = {};

          reviewResponse.data.forEach((review) => {
            existingReviews[review.product_id] = {
              rating: review.rating,
              review: review.review || "",
              submitted: true,
              reviewId: review.id,
            };
          });

          setReviews(existingReviews);
          setEditingReviews({});
        } catch (reviewError) {
          console.error("Unable to load existing reviews:", reviewError);

          setReviewMessages({
            general: {
              type: "error",
              text: t("orderDetails.reviewLoadFailed"),
            },
          });
        }
      } else {
        setReviews({});
      }
    } catch (error) {
      console.error(error);

      setError(getApiErrorMessage(error, t("orderDetails.loadFailed")));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  // Update review form values
  const handleReviewChange = (productId, field, value) => {
    setReviews((previous) => ({
      ...previous,
      [productId]: {
        ...previous[productId],
        [field]: value,
      },
    }));
  };

  // Submit new product review
  const submitReview = async (productId) => {
    const reviewData = reviews[productId] || {};

    if (!reviewData.rating) {
      setReviewMessages((previous) => ({
        ...previous,
        [productId]: {
          type: "error",
          text: t("orderDetails.selectRating"),
        },
      }));

      return;
    }

    try {
      setReviewLoading((previous) => ({
        ...previous,
        [productId]: true,
      }));

      setReviewMessages((previous) => ({
        ...previous,
        [productId]: null,
      }));

      const response = await createProductReview({
        product_id: productId,
        order_id: order.id,
        rating: reviewData.rating,
        review: reviewData.review || "",
      });

      const savedReview = response.data.data;

      setReviews((previous) => ({
        ...previous,
        [productId]: {
          rating: savedReview.rating,
          review: savedReview.review || "",
          submitted: true,
          reviewId: savedReview.id,
        },
      }));

      setReviewMessages((previous) => ({
        ...previous,
        [productId]: {
          type: "success",
          text:
            response.data.message || t("orderDetails.reviewSubmittedMessage"),
        },
      }));
    } catch (error) {
      console.error(error);

      setReviewMessages((previous) => ({
        ...previous,
        [productId]: {
          type: "error",
          text: getApiErrorMessage(error, t("orderDetails.reviewSubmitFailed")),
        },
      }));
    } finally {
      setReviewLoading((previous) => ({
        ...previous,
        [productId]: false,
      }));
    }
  };

  // Update existing product review
  const updateReview = async (productId) => {
    const reviewData = reviews[productId] || {};

    if (!reviewData.rating) {
      setReviewMessages((previous) => ({
        ...previous,
        [productId]: {
          type: "error",
          text: t("orderDetails.selectRating"),
        },
      }));

      return;
    }

    try {
      setReviewLoading((previous) => ({
        ...previous,
        [productId]: true,
      }));

      setReviewMessages((previous) => ({
        ...previous,
        [productId]: null,
      }));

      const response = await updateProductReview(reviewData.reviewId, {
        rating: reviewData.rating,
        review: reviewData.review || "",
      });

      const updatedReview = response.data.data;

      setReviews((previous) => ({
        ...previous,
        [productId]: {
          ...previous[productId],
          rating: updatedReview.rating,
          review: updatedReview.review || "",
          submitted: true,
        },
      }));

      setEditingReviews((previous) => ({
        ...previous,
        [productId]: false,
      }));

      setReviewMessages((previous) => ({
        ...previous,
        [productId]: {
          type: "success",
          text: response.data.message || t("orderDetails.reviewUpdatedMessage"),
        },
      }));
    } catch (error) {
      console.error(error);

      setReviewMessages((previous) => ({
        ...previous,
        [productId]: {
          type: "error",
          text: getApiErrorMessage(error, t("orderDetails.reviewUpdateFailed")),
        },
      }));
    } finally {
      setReviewLoading((previous) => ({
        ...previous,
        [productId]: false,
      }));
    }
  };

  // Cancel editing and restore saved review
  const cancelEditReview = (productId) => {
    const originalReview = reviews[productId];

    setReviews((previous) => ({
      ...previous,
      [productId]: {
        ...previous[productId],
        rating: originalReview.savedRating,
        review: originalReview.savedReview,
      },
    }));

    setEditingReviews((previous) => ({
      ...previous,
      [productId]: false,
    }));

    setReviewMessages((previous) => ({
      ...previous,
      [productId]: null,
    }));
  };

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

      const response = await cancelOrderRequest(id);
      setMessage(response.data.message || t("orderDetails.orderCancelled"));

      setShowCancelDialog(false);

      await fetchOrder();
    } catch (error) {
      console.error(error);

      setError(getApiErrorMessage(error, t("orderDetails.orderCancelFailed")));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-gray-600">{t("orderDetails.loading")}</p>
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
          ← {t("orderDetails.backToOrders")}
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
          ← {t("orderDetails.backToOrders")}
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
            {t("orderDetails.title")}
          </p>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {order.order_number}
              </h1>

              <p className="mt-2 text-sm text-gray-500">
                {t("orderDetails.orderedOn")} {formatDate(order.created_at)}
              </p>
            </div>

            <span
              className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${statusClass(order.status)}`}
            >
              {t(`orderDetails.status.${order.status}`, {
                defaultValue: order.status,
              })}
            </span>
          </div>
        </div>

        {/* Order Timeline */}
        <OrderTimeline order={order} />
        <br />

        {/* Products */}
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900">
            {t("orderDetails.orderedProducts")}
          </h2>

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
                      {t("orderDetails.quantity")}: {item.quantity}
                    </p>
                  </div>

                  <p className="font-semibold text-gray-900">
                    ₹{formatPrice(item.line_total)}
                  </p>
                </div>
              ))
            ) : (
              <p className="py-4 text-sm text-gray-500">
                {t("orderDetails.noProducts")}
              </p>
            )}
          </div>
        </section>

        {/* Product Return Request */}
        {order.status === "delivered" && (
          <div className="mt-6">
            <ReturnRequestForm order={order} />
          </div>
        )}

        {/* Product Reviews */}
        {order.status === "delivered" && (
          <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-gray-900">
              {t("orderDetails.rateProducts")}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {t("orderDetails.reviewDescription")}
            </p>

            {reviewMessages.general && (
              <p className="mt-3 text-sm text-red-600">
                {reviewMessages.general.text}
              </p>
            )}

            <div className="mt-5 divide-y divide-gray-100">
              {order.items?.map((item) => {
                const productId = item.product_id;
                const reviewData = reviews[productId] || {};
                const reviewMessage = reviewMessages[productId];
                const isEditing = editingReviews[productId];

                return (
                  <div key={item.id} className="py-5">
                    <h3 className="font-semibold text-gray-900">
                      {item.product_name}
                    </h3>

                    {/* Display saved review */}
                    {reviewData.submitted && !isEditing ? (
                      <div className="mt-3 rounded-xl border border-green-200 bg-green-50 p-4">
                        <p className="font-semibold text-green-700">
                          ✓ {t("orderDetails.reviewSubmitted")}
                        </p>

                        <div className="mt-2 flex gap-1 text-xl text-yellow-400">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <span key={star}>
                              {star <= reviewData.rating ? "★" : "☆"}
                            </span>
                          ))}
                        </div>

                        <p className="mt-2 text-sm text-gray-700">
                          {reviewData.review || t("orderDetails.noComment")}
                        </p>

                        <button
                          type="button"
                          onClick={() => {
                            setReviews((previous) => ({
                              ...previous,
                              [productId]: {
                                ...previous[productId],
                                savedRating: previous[productId].rating,
                                savedReview: previous[productId].review,
                              },
                            }));

                            setEditingReviews((previous) => ({
                              ...previous,
                              [productId]: true,
                            }));
                          }}
                          className="mt-3 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700"
                        >
                          {t("orderDetails.editReview")}
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="mt-3 text-sm font-medium text-gray-700">
                          {t("orderDetails.yourRating")}
                        </p>

                        <div className="mt-2 flex gap-2">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() =>
                                handleReviewChange(productId, "rating", star)
                              }
                              className={`text-3xl ${
                                star <= (reviewData.rating || 0)
                                  ? "text-yellow-400"
                                  : "text-gray-300"
                              }`}
                              aria-label={t("orderDetails.rateOutOfFive", {
                                rating: star,
                              })}
                            >
                              ★
                            </button>
                          ))}
                        </div>

                        <textarea
                          rows="3"
                          value={reviewData.review || ""}
                          onChange={(e) =>
                            handleReviewChange(
                              productId,
                              "review",
                              e.target.value,
                            )
                          }
                          placeholder={t("orderDetails.reviewPlaceholder")}
                          className="mt-4 w-full rounded-xl border border-gray-300 p-3 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                        />

                        {reviewMessage && (
                          <p
                            className={`mt-2 text-sm ${
                              reviewMessage.type === "success"
                                ? "text-green-600"
                                : "text-red-600"
                            }`}
                          >
                            {reviewMessage.text}
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              reviewData.submitted
                                ? updateReview(productId)
                                : submitReview(productId)
                            }
                            disabled={reviewLoading[productId]}
                            className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {reviewLoading[productId]
                              ? t("orderDetails.saving")
                              : reviewData.submitted
                                ? t("orderDetails.updateReview")
                                : t("orderDetails.submitReview")}
                          </button>

                          {reviewData.submitted && (
                            <button
                              type="button"
                              onClick={() => cancelEditReview(productId)}
                              disabled={reviewLoading[productId]}
                              className="rounded-xl border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                            >
                              {t("orderDetails.cancel")}
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Price Summary */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900">
            {t("orderDetails.priceSummary")}
          </h2>

          <div className="mt-5 space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">
                {t("orderDetails.subtotal")}
              </span>

              <span className="font-medium text-gray-900">
                ₹{formatPrice(order.subtotal)}
              </span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-gray-500">
                {t("orderDetails.shipping")}
              </span>

              <span className="font-medium text-gray-900">
                ₹{formatPrice(order.shipping_amount)}
              </span>
            </div>

            <div className="flex justify-between border-t border-gray-200 pt-4">
              <span className="font-bold text-gray-900">
                {t("orderDetails.total")}
              </span>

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
              {t("orderDetails.deliveryAddress")}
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
              {t("orderDetails.phone")}: {order.address.phone}
            </p>
          </section>
        )}

        {/* Payment Information */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900">
            {t("orderDetails.paymentInformation")}
          </h2>

          <div className="mt-4 flex flex-wrap justify-between gap-3 border-b border-gray-100 pb-4 text-sm">
            <span className="text-gray-500">
              {t("orderDetails.paymentMethod")}
            </span>

            <span className="font-semibold uppercase text-gray-900">
              {order.payment?.payment_method || "COD"}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap justify-between gap-3 text-sm">
            <span className="text-gray-500">
              {t("orderDetails.paymentStatus")}
            </span>

            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClass(paymentStatus)}`}
            >
              {t(`orderDetails.status.${paymentStatus}`, {
                defaultValue: paymentStatus,
              })}
            </span>
          </div>

          {paymentStatus === "pending" && (
            <p className="mt-3 text-sm text-gray-500">
              {t("orderDetails.pendingPaymentInfo")}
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
            {t("orderDetails.cancelOrder")}
          </button>
        )}

        {/* Shared Confirmation Dialog */}
        <ConfirmDialog
          isOpen={showCancelDialog}
          title={t("orderDetails.cancelTitle")}
          message={t("orderDetails.cancelMessage")}
          confirmText={t("orderDetails.confirmCancel")}
          cancelText={t("orderDetails.keepOrder")}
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
