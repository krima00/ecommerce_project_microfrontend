import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { getProductById, getProductReviews } from "./api/productApi";
import { getApiErrorMessage } from "./utils/apiError";

function ProductDetails({ id }) {
  const { t, i18n } = useTranslation();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);

  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);

  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const localeMap = {
    en: "en-IN",
    hi: "hi-IN",
    gu: "gu-IN",
    mr: "mr-IN",
  };

  const currentLocale = localeMap[i18n.language] || "en-IN";

  // Get product details
  useEffect(() => {
    let isMounted = true;

    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError("");
        setProduct(null);

        const response = await getProductById(id);

        if (isMounted) {
          setProduct(response?.data || null);
        }
      } catch (error) {
        console.error("Product error:", error);

        if (isMounted) {
          setError(getApiErrorMessage(error, t("productDetails.loadError")));
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    if (id) {
      fetchProduct();
    } else {
      setLoading(false);
      setError(t("productDetails.invalidId"));
    }

    return () => {
      isMounted = false;
    };
  }, [id, t]);

  // Get product reviews
  useEffect(() => {
    let isMounted = true;

    const fetchReviews = async () => {
      try {
        const result = await getProductReviews(id, currentPage);

        if (!isMounted) return;

        setReviews(result?.data?.data || []);
        setAverageRating(Number(result?.average_rating || 0));
        setTotalReviews(Number(result?.total_reviews || 0));
        setLastPage(Number(result?.data?.last_page) || 1);
      } catch (error) {
        console.error("Review error:", error);

        if (isMounted) {
          setReviews([]);
        }
      }
    };

    if (id) {
      fetchReviews();
    }

    return () => {
      isMounted = false;
    };
  }, [id, currentPage]);

  // Display stars
  const renderStars = (rating) => {
    const safeRating = Math.min(
      5,
      Math.max(0, Math.round(Number(rating) || 0)),
    );

    return (
      <span className="text-yellow-500">
        {"★".repeat(safeRating)}
        {"☆".repeat(5 - safeRating)}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-gray-600">
        {t("productDetails.loading")}
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="p-10 text-center text-red-600">
        {error || t("productDetails.notFound")}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-6 py-10 md:px-10">
      {/* Back Button */}
      <a
        href="/products"
        className="mb-8 inline-block font-medium text-violet-700 hover:text-violet-900"
      >
        ← {t("productDetails.backToProducts")}
      </a>

      {/* Product Information */}
      <div className="grid grid-cols-1 gap-10 rounded-2xl bg-white p-6 shadow-sm md:grid-cols-2 md:p-10">
        {/* Product Image */}
        <div className="overflow-hidden rounded-xl bg-gray-100">
          <img
            src={
              product.image_url || "https://placehold.co/600x500?text=Product"
            }
            alt={product.name}
            className="h-80 w-full object-cover md:h-full"
          />
        </div>

        {/* Product Details */}
        <div className="flex flex-col justify-center">
          <p className="font-medium text-violet-600">
            {product.category?.name}
          </p>

          <h1 className="mt-3 text-3xl font-bold text-gray-800">
            {product.name}
          </h1>

          {/* Rating */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {renderStars(averageRating)}

            <span className="font-semibold text-gray-700">
              {averageRating.toFixed(1)} / 5
            </span>

            <span className="text-sm text-gray-500">
              ({t("productDetails.reviews", { count: totalReviews })})
            </span>
          </div>

          {/* Description */}
          <p className="mt-6 leading-7 text-gray-600">
            {product.description || t("productDetails.noDescription")}
          </p>

          {/* Price */}
          <p className="mt-6 text-3xl font-bold text-violet-700">
            ₹{Number(product.price).toLocaleString(currentLocale)}
          </p>

          {/* Stock */}
          <div className="mt-4">
            {product.stock > 0 ? (
              <span className="rounded-full bg-green-100 px-4 py-2 text-sm font-medium text-green-700">
                {t("productDetails.inStock", {
                  count: product.stock,
                })}
              </span>
            ) : (
              <span className="rounded-full bg-red-100 px-4 py-2 text-sm font-medium text-red-700">
                {t("productDetails.outOfStock")}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Customer Reviews */}
      <div className="mt-12 rounded-2xl bg-white p-6 shadow-sm md:p-8">
        <h2 className="text-2xl font-bold text-gray-800">
          {t("productDetails.customerReviews")}
        </h2>

        <div className="mt-4">
          <p className="text-3xl font-bold text-gray-800">
            {averageRating.toFixed(1)} / 5
          </p>

          <div className="mt-1">{renderStars(Math.round(averageRating))}</div>

          <p className="mt-1 text-sm text-gray-500">
            {t("productDetails.basedOnReviews", {
              count: totalReviews,
            })}
          </p>
        </div>

        <div className="my-6 border-t border-gray-100" />

        {reviews.length === 0 ? (
          <p className="py-8 text-center text-gray-500">
            {t("productDetails.noReviews")}
          </p>
        ) : (
          <div className="space-y-6">
            {reviews.map((review) => (
              <div
                key={review.id}
                className="border-b border-gray-100 pb-6 last:border-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-gray-800">
                    {review.user?.name || t("productDetails.customer")}
                  </h3>

                  <span className="text-sm text-gray-500">
                    {review.created_at
                      ? new Date(review.created_at).toLocaleDateString(
                          currentLocale,
                        )
                      : ""}
                  </span>
                </div>

                <div className="mt-2">{renderStars(review.rating)}</div>

                <p className="mt-3 leading-6 text-gray-600">
                  {review.review || t("productDetails.noComment")}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Review Pagination */}
        {lastPage > 1 && (
          <div className="mt-8 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
              className="rounded-lg border px-4 py-2 disabled:opacity-40"
            >
              {t("productDetails.previous")}
            </button>

            <span className="text-sm text-gray-600">
              {t("productDetails.page", {
                current: currentPage,
                last: lastPage,
              })}
            </span>

            <button
              type="button"
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage === lastPage}
              className="rounded-lg border px-4 py-2 disabled:opacity-40"
            >
              {t("productDetails.next")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default ProductDetails;
