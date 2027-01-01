import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { getCategories, getProducts, addProductToCart } from "./api/productApi";

import { getApiErrorMessage } from "./utils/apiError";

const MAX_PRICE = 50000;

function Products() {
  const { t } = useTranslation();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [selectedCategory, setSelectedCategory] = useState("");
  const [search, setSearch] = useState("");

  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(MAX_PRICE);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [addingProducts, setAddingProducts] = useState([]);

  const [currentPage, setCurrentPage] = useState(1);

  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 12,
  });

  // Get categories
  useEffect(() => {
    let isMounted = true;

    getCategories()
      .then((response) => {
        if (!isMounted) return;

        const data = response?.data;
        setCategories(Array.isArray(data) ? data : []);
      })
      .catch((error) => {
        console.error("Category error:", error);

        if (isMounted) {
          setCategories([]);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Get products with search, category and price range
  useEffect(() => {
    let isMounted = true;

    setLoading(true);
    setError("");

    getProducts({
      page: currentPage,
      category: selectedCategory || undefined,
      search: search.trim() || undefined,
      min_price: minPrice,
      max_price: maxPrice,
    })
      .then((response) => {
        if (!isMounted) return;

        const data = response?.data;
        const pageData = response?.pagination;

        setProducts(Array.isArray(data) ? data : []);

        if (pageData) {
          setPagination({
            current_page: Number(pageData.current_page) || 1,
            last_page: Math.max(1, Number(pageData.last_page) || 1),
            total: Number(pageData.total) || 0,
            per_page: Number(pageData.per_page) || 12,
          });
        }
      })
      .catch((error) => {
        if (!isMounted) return;

        console.error("Products error:", error);

        setError(getApiErrorMessage(error, t("productErrors.load")));
        setProducts([]);
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [currentPage, selectedCategory, search, minPrice, maxPrice, t]);

  // Add product to cart
  const addToCart = async (productId) => {
    const token = localStorage.getItem("auth_token");

    if (!token) {
      window.location.href = "/login";
      return;
    }

    const product = products.find(
      (item) => Number(item.id) === Number(productId),
    );

    if (!product || !Number.isInteger(Number(product.id))) {
      setError("Invalid product.");
      return;
    }

    const stock = Number(product.stock);

    if (!Number.isInteger(stock) || stock <= 0) {
      setError("This product is currently out of stock.");
      return;
    }

    if (addingProducts.includes(productId)) {
      return;
    }

    try {
      setAddingProducts((prev) => [...prev, productId]);

      setMessage("");
      setError("");

      await addProductToCart(productId, 1);

      window.dispatchEvent(new Event("cart-updated"));

      setMessage(t("productMessages.added"));
    } catch (error) {
      console.error("Add to cart error:", error);

      if (error.response?.status === 401) {
        setError(t("productErrors.session"));
      } else {
        setError(getApiErrorMessage(error, t("productErrors.add")));
      }
    } finally {
      setAddingProducts((prev) => prev.filter((id) => id !== productId));
    }
  };

  // Clear filters
  const clearFilters = () => {
    setSearch("");
    setSelectedCategory("");
    setMinPrice(0);
    setMaxPrice(MAX_PRICE);
    setCurrentPage(1);
  };

  // Change page
  const changePage = (page) => {
    const validPage = Number(page);

    if (
      Number.isInteger(validPage) &&
      validPage >= 1 &&
      validPage <= pagination.last_page
    ) {
      setCurrentPage(validPage);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 md:p-8">
      <h1 className="mb-2 text-3xl font-bold text-gray-800">
        {t("productPage.title")}
      </h1>

      <p className="mb-6 text-gray-500">{t("productPage.description")}</p>

      {/* Search, Category and Price Filters */}
      <div className="mb-7 grid grid-cols-1 items-end gap-4 rounded-xl bg-white p-5 shadow-sm lg:grid-cols-12">
        {/* Search Bar */}
        <div className="lg:col-span-4">
          <label className="mb-2 block text-sm font-medium text-gray-700">
            {t("productPage.search")}
          </label>

          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              🔍
            </span>

            <input
              type="text"
              value={search}
              maxLength={100}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
              placeholder={t("productPage.searchPlaceholder")}
              className="w-full rounded-lg border border-gray-300 py-3 pl-10 pr-4 outline-none transition focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
            />
          </div>
        </div>

        {/* Category Dropdown */}
        <div className="lg:col-span-2">
          <label className="mb-2 block text-sm font-medium text-gray-700">
            {t("productPage.category")}
          </label>

          <select
            value={selectedCategory}
            onChange={(event) => {
              setSelectedCategory(event.target.value);
              setCurrentPage(1);
            }}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-3 outline-none focus:border-violet-600"
          >
            <option value="">{t("productPage.allCategories")}</option>

            {categories.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        {/* Price Range */}
        <div className="lg:col-span-4">
          <div className="mb-2 flex items-center justify-between">
            <label className="text-sm font-medium text-gray-700">
              {t("productPage.priceRange")}
            </label>

            <span className="text-sm font-semibold text-violet-700">
              ₹{minPrice.toLocaleString("en-IN")} – ₹
              {maxPrice.toLocaleString("en-IN")}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs text-gray-500">
                {t("productPage.minPrice")}
              </label>

              <input
                type="range"
                min="0"
                max={MAX_PRICE}
                step="100"
                value={minPrice}
                onChange={(event) => {
                  const value = Number(event.target.value);

                  if (
                    Number.isFinite(value) &&
                    value >= 0 &&
                    value <= MAX_PRICE
                  ) {
                    setMinPrice(Math.min(value, maxPrice));
                    setCurrentPage(1);
                  }
                }}
                className="w-full cursor-pointer accent-violet-700"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-gray-500">
                {t("productPage.maxPrice")}
              </label>

              <input
                type="range"
                min="0"
                max={MAX_PRICE}
                step="100"
                value={maxPrice}
                onChange={(event) => {
                  const value = Number(event.target.value);

                  if (
                    Number.isFinite(value) &&
                    value >= 0 &&
                    value <= MAX_PRICE
                  ) {
                    setMaxPrice(Math.max(value, minPrice));
                    setCurrentPage(1);
                  }
                }}
                className="w-full cursor-pointer accent-violet-700"
              />
            </div>
          </div>
        </div>

        {/* Clear Filters */}
        <div className="lg:col-span-2">
          <button
            type="button"
            onClick={clearFilters}
            className="w-full rounded-lg border border-gray-300 px-4 py-3 font-medium text-gray-700 transition hover:border-violet-600 hover:bg-violet-50 hover:text-violet-700"
          >
            {t("productPage.clearFilters")}
          </button>
        </div>
      </div>

      <p className="mb-6 text-gray-500">
        {t("productPage.showing", {
          count: products.length,
          total: pagination.total,
        })}
      </p>

      {/* Success Message */}
      {message && (
        <p className="mb-4 rounded-lg bg-green-100 p-3 text-green-700">
          {message}
        </p>
      )}

      {/* Error Message */}
      {error && (
        <p className="mb-4 rounded-lg bg-red-100 p-3 text-red-700">{error}</p>
      )}

      {loading ? (
        <p className="py-10 text-center">{t("productPage.loading")}</p>
      ) : products.length === 0 ? (
        <p className="py-10 text-center text-gray-500">
          {t("productPage.noProducts")}
        </p>
      ) : (
        <>
          {/* Product Cards */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => {
              const stock = Number(product.stock);
              const isOutOfStock = !Number.isInteger(stock) || stock <= 0;
              const isAdding = addingProducts.includes(product.id);

              return (
                <div
                  key={product.id}
                  className="group overflow-hidden rounded-xl bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="overflow-hidden bg-gray-100">
                    <img
                      src={
                        product.image_url ||
                        "https://placehold.co/400x250?text=Product"
                      }
                      alt={product.name || "Product"}
                      className="h-52 w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>

                  <div className="p-5">
                    <p className="text-sm font-medium text-violet-600">
                      {product.category?.name}
                    </p>

                    <h2 className="mt-2 text-lg font-semibold text-gray-800">
                      {product.name}
                    </h2>

                    {/* Product Rating */}
                    <div className="mt-2 flex items-center gap-2 text-sm">
                      {Number(product.reviews_count || 0) > 0 ? (
                        <>
                          <span className="text-yellow-500">
                            {"★".repeat(
                              Math.min(
                                5,
                                Math.max(
                                  0,
                                  Math.round(
                                    Number(product.average_rating || 0),
                                  ),
                                ),
                              ),
                            )}
                          </span>

                          <span className="font-semibold text-gray-700">
                            {Number(product.average_rating || 0).toFixed(1)}
                          </span>

                          <span className="text-gray-500">
                            {t("productPage.reviews", {
                              count: product.reviews_count,
                            })}
                          </span>
                        </>
                      ) : (
                        <span className="text-gray-400">
                          {t("productPage.noReviews")}
                        </span>
                      )}
                    </div>

                    <p className="mt-2 line-clamp-2 text-sm text-gray-500">
                      {product.description}
                    </p>

                    <div className="mt-4 flex items-center justify-between">
                      <p className="text-xl font-bold text-violet-700">
                        ₹{Number(product.price || 0).toLocaleString("en-IN")}
                      </p>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          !isOutOfStock
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {!isOutOfStock
                          ? t("productPage.inStock")
                          : t("productPage.outOfStock")}
                      </span>
                    </div>

                    {/* View Product Details */}
                    <a
                      href={`/products/${product.id}`}
                      className="mt-5 block w-full rounded-lg border border-violet-700 px-4 py-3 text-center font-medium text-violet-700 transition hover:bg-violet-50"
                    >
                      {t("productPage.viewDetails")}
                    </a>

                    {/* Add to Cart */}
                    <button
                      type="button"
                      onClick={() => addToCart(product.id)}
                      disabled={isAdding || isOutOfStock}
                      className="mt-3 w-full rounded-lg bg-violet-700 px-4 py-3 font-medium text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isAdding
                        ? t("productPage.adding")
                        : isOutOfStock
                          ? t("productPage.outOfStock")
                          : t("productPage.addToCart")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {pagination.last_page > 1 && (
            <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => changePage(currentPage - 1)}
                disabled={currentPage === 1}
                className="rounded-lg border px-4 py-2 disabled:opacity-40"
              >
                {t("productPage.previous")}
              </button>

              {Array.from(
                { length: pagination.last_page },
                (_, index) => index + 1,
              ).map((page) => (
                <button
                  type="button"
                  key={page}
                  onClick={() => changePage(page)}
                  className={`rounded-lg px-4 py-2 ${
                    currentPage === page
                      ? "bg-violet-700 text-white"
                      : "border bg-white text-gray-700"
                  }`}
                >
                  {page}
                </button>
              ))}

              <button
                type="button"
                onClick={() => changePage(currentPage + 1)}
                disabled={currentPage === pagination.last_page}
                className="rounded-lg border px-4 py-2 disabled:opacity-40"
              >
                {t("productPage.next")}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Products;
