import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "http://127.0.0.1:8000/api";
const MAX_PRICE = 50000;

function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [selectedCategory, setSelectedCategory] = useState("");
  const [search, setSearch] = useState("");

  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(MAX_PRICE);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [addingProduct, setAddingProduct] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);

  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 12,
  });

  // Get categories
  useEffect(() => {
    axios
      .get(`${API_URL}/categories`)
      .then((response) => {
        setCategories(response.data.data);
      })
      .catch((error) => {
        console.error("Category error:", error);
      });
  }, []);

  // Get products with search, category and price range
  useEffect(() => {
    setLoading(true);
    setError("");

    axios
      .get(`${API_URL}/products`, {
        params: {
          page: currentPage,
          category: selectedCategory || undefined,
          search: search.trim() || undefined,
          min_price: minPrice,
          max_price: maxPrice,
        },
      })
      .then((response) => {
        setProducts(response.data.data);
        setPagination(response.data.pagination);
      })
      .catch((error) => {
        console.error(error);
        setError("Unable to load products.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [currentPage, selectedCategory, search, minPrice, maxPrice]);

  // Add product to cart
  const addToCart = async (productId) => {
    const token = localStorage.getItem("auth_token");

    if (!token) {
      window.location.href = "/login";
      return;
    }

    try {
      setAddingProduct(productId);
      setMessage("");
      setError("");

      await axios.post(
        `${API_URL}/cart/items`,
        {
          product_id: productId,
          quantity: 1,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        },
      );

      window.dispatchEvent(new Event("cart-updated"));
      setMessage("Product added to cart successfully!");
    } catch (error) {
      console.error(error);

      if (error.response?.status === 401) {
        setError("Your session is invalid. Please login again.");
      } else {
        setError(
          error.response?.data?.message || "Unable to add product to cart.",
        );
      }
    } finally {
      setAddingProduct(null);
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
    if (page >= 1 && page <= pagination.last_page) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 md:p-8">
      <h1 className="mb-2 text-3xl font-bold text-gray-800">Our Products</h1>

      <p className="mb-6 text-gray-500">
        Find the products you are looking for.
      </p>

      {/* Search, Category and Price Filters */}
      <div className="mb-7 grid grid-cols-1 items-end gap-4 rounded-xl bg-white p-5 shadow-sm lg:grid-cols-12">
        {/* Search Bar */}
        <div className="lg:col-span-4">
          <label className="mb-2 block text-sm font-medium text-gray-700">
            Search Products
          </label>

          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              🔍
            </span>

            <input
              type="text"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by product name..."
              className="w-full rounded-lg border border-gray-300 py-3 pl-10 pr-4 outline-none transition focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
            />
          </div>
        </div>

        {/* Category Dropdown */}
        <div className="lg:col-span-2">
          <label className="mb-2 block text-sm font-medium text-gray-700">
            Category
          </label>

          <select
            value={selectedCategory}
            onChange={(event) => {
              setSelectedCategory(event.target.value);
              setCurrentPage(1);
            }}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-3 outline-none focus:border-violet-600"
          >
            <option value="">All Categories</option>

            {categories.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        {/* Price Range Sliders */}
        <div className="lg:col-span-4">
          <div className="mb-2 flex items-center justify-between">
            <label className="text-sm font-medium text-gray-700">
              Price Range
            </label>

            <span className="text-sm font-semibold text-violet-700">
              ₹{minPrice.toLocaleString("en-IN")} – ₹
              {maxPrice.toLocaleString("en-IN")}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Minimum Price */}
            <div>
              <label className="mb-1 block text-xs text-gray-500">
                Min Price
              </label>

              <input
                type="range"
                min="0"
                max={MAX_PRICE}
                step="100"
                value={minPrice}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  setMinPrice(Math.min(value, maxPrice));
                  setCurrentPage(1);
                }}
                className="w-full cursor-pointer accent-violet-700"
              />
            </div>

            {/* Maximum Price */}
            <div>
              <label className="mb-1 block text-xs text-gray-500">
                Max Price
              </label>

              <input
                type="range"
                min="0"
                max={MAX_PRICE}
                step="100"
                value={maxPrice}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  setMaxPrice(Math.max(value, minPrice));
                  setCurrentPage(1);
                }}
                className="w-full cursor-pointer accent-violet-700"
              />
            </div>
          </div>
        </div>

        {/* Clear Filters */}
        <div className="lg:col-span-2">
          <button
            onClick={clearFilters}
            className="w-full rounded-lg border border-gray-300 px-4 py-3 font-medium text-gray-700 transition hover:border-violet-600 hover:bg-violet-50 hover:text-violet-700"
          >
            Clear Filters
          </button>
        </div>
      </div>

      <p className="mb-6 text-gray-500">
        Showing {products.length} products on this page out of{" "}
        {pagination.total}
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
        <p className="py-10 text-center">Loading products...</p>
      ) : products.length === 0 ? (
        <p className="py-10 text-center text-gray-500">No products found.</p>
      ) : (
        <>
          {/* Product Cards */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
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
                    alt={product.name}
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

                  <p className="mt-2 line-clamp-2 text-sm text-gray-500">
                    {product.description}
                  </p>

                  <div className="mt-4 flex items-center justify-between">
                    <p className="text-xl font-bold text-violet-700">
                      ₹{Number(product.price).toLocaleString("en-IN")}
                    </p>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        product.stock > 0
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {product.stock > 0 ? "In Stock" : "Out of Stock"}
                    </span>
                  </div>

                  <button
                    onClick={() => addToCart(product.id)}
                    disabled={addingProduct === product.id || product.stock < 1}
                    className="mt-5 w-full rounded-lg bg-violet-700 px-4 py-3 font-medium text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {addingProduct === product.id
                      ? "Adding..."
                      : product.stock < 1
                        ? "Out of Stock"
                        : "Add to Cart"}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {pagination.last_page > 1 && (
            <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
              <button
                onClick={() => changePage(currentPage - 1)}
                disabled={currentPage === 1}
                className="rounded-lg border px-4 py-2 disabled:opacity-40"
              >
                Previous
              </button>

              {Array.from(
                { length: pagination.last_page },
                (_, index) => index + 1,
              ).map((page) => (
                <button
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
                onClick={() => changePage(currentPage + 1)}
                disabled={currentPage === pagination.last_page}
                className="rounded-lg border px-4 py-2 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Products;
