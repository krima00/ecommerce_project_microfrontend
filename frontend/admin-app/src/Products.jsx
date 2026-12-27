import { useEffect, useState } from "react";
import axios from "axios";
import ConfirmDialog from "../../shared/ConfirmDialog";

const API_URL = "http://127.0.0.1:8000/api";

const emptyForm = {
  category_id: "",
  name: "",
  slug: "",
  description: "",
  price: "",
  image_url: "",
  stock: "",
};

function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const [showModal, setShowModal] = useState(false);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const token = localStorage.getItem("auth_token");

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
  };

  // Fetch products
  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        `${API_URL}/admin/products?page=${page}`,
        { headers },
      );

      setProducts(response.data.data.data);
      setLastPage(response.data.data.last_page);
    } catch (error) {
      setError(error.response?.data?.message || "Unable to load products.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch categories
  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API_URL}/categories`);
      setCategories(response.data.data);
    } catch (error) {
      console.log("Category loading failed:", error);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [page]);

  useEffect(() => {
    fetchCategories();
  }, []);

  // Form change
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // Open Add Modal
  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  };

  // Open Edit Modal
  const openEditModal = (product) => {
    setEditingId(product.id);

    setForm({
      category_id: product.category_id,
      name: product.name,
      slug: product.slug,
      description: product.description || "",
      price: product.price,
      image_url: product.image_url || "",
      stock: product.stock,
    });

    setError("");
    setShowModal(true);
  };

  // Save Product
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const payload = {
        ...form,
        category_id: Number(form.category_id),
        price: Number(form.price),
        stock: Number(form.stock),
        image_url: form.image_url || null,
      };

      if (editingId) {
        await axios.put(`${API_URL}/admin/products/${editingId}`, payload, {
          headers,
        });

        setMessage("Product updated successfully.");
      } else {
        await axios.post(
          `${API_URL}/admin/products`,
          {
            ...payload,
            is_active: true,
          },
          { headers },
        );

        setMessage("Product added successfully.");
      }

      setShowModal(false);
      setForm(emptyForm);
      setEditingId(null);

      if (!editingId && page !== 1) {
        setPage(1);
      } else {
        fetchProducts();
      }
    } catch (error) {
      setError(error.response?.data?.message || "Unable to save product.");
    } finally {
      setSaving(false);
    }
  };

  // Toggle Product Status
  const toggleStatus = async (id) => {
    try {
      setError("");
      setMessage("");

      await axios.patch(
        `${API_URL}/admin/products/${id}/status`,
        {},
        { headers },
      );

      setMessage("Product status updated successfully.");
      fetchProducts();
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to update product status.",
      );
    }
  };

  // Open Delete Confirmation
  const confirmDeleteProduct = (id) => {
    setSelectedProductId(id);
    setShowDeleteDialog(true);
  };

  // Delete Product
  const deleteProduct = async () => {
    try {
      setDeleting(true);
      setError("");
      setMessage("");

      await axios.delete(`${API_URL}/admin/products/${selectedProductId}`, {
        headers,
      });

      setMessage("Product deleted successfully.");
      setShowDeleteDialog(false);
      setSelectedProductId(null);
      fetchProducts();
    } catch (error) {
      setError(error.response?.data?.message || "Unable to delete product.");
    } finally {
      setDeleting(false);
    }
  };

  // Search and filter current page
  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      !selectedCategory || String(product.category_id) === selectedCategory;

    const matchesStatus =
      selectedStatus === "" ||
      String(Number(product.is_active)) === selectedStatus;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Summary counts for currently loaded page
  const totalProducts = products.length;
  const activeProducts = products.filter((p) => p.is_active).length;
  const inactiveProducts = products.filter((p) => !p.is_active).length;
  const outOfStockProducts = products.filter(
    (p) => Number(p.stock) === 0,
  ).length;

  const clearFilters = () => {
    setSearch("");
    setSelectedCategory("");
    setSelectedStatus("");
  };

  const formatPrice = (price) =>
    Number(price).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    });

  const inputClass =
    "w-full rounded-lg border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100";

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-7">
      {/* Page Header */}
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 flex items-center gap-2 text-sm text-gray-400">
            <span>Dashboard</span>
            <span>/</span>
            <span className="text-indigo-600">Products</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-gray-800 md:text-3xl">
            Product Management
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage your products, inventory and availability.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700"
        >
          <span className="text-lg">+</span>
          Add New Product
        </button>
      </div>

      {/* Success Message */}
      {message && (
        <div className="mb-5 flex items-center justify-between rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          <span>{message}</span>
          <button onClick={() => setMessage("")}>✕</button>
        </div>
      )}

      {/* Error Message */}
      {error && !showModal && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Total Products
              </p>
              <h2 className="mt-2 text-3xl font-bold text-gray-800">
                {totalProducts}
              </h2>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-2xl">
              📦
            </div>
          </div>
          <p className="mt-3 text-xs text-gray-400">Current page products</p>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Active Products
              </p>
              <h2 className="mt-2 text-3xl font-bold text-green-600">
                {activeProducts}
              </h2>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-2xl">
              ✓
            </div>
          </div>
          <p className="mt-3 text-xs text-gray-400">Currently available</p>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Inactive Products
              </p>
              <h2 className="mt-2 text-3xl font-bold text-red-500">
                {inactiveProducts}
              </h2>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-2xl">
              ⏸
            </div>
          </div>
          <p className="mt-3 text-xs text-gray-400">Not visible to customers</p>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Out of Stock</p>
              <h2 className="mt-2 text-3xl font-bold text-orange-500">
                {outOfStockProducts}
              </h2>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-2xl">
              ⚠
            </div>
          </div>
          <p className="mt-3 text-xs text-gray-400">Products needing restock</p>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-gray-800">Products</h3>
            <p className="mt-1 text-xs text-gray-400">
              Search and filter your product inventory.
            </p>
          </div>

          <button
            onClick={clearFilters}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
          >
            Clear filters
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              🔍
            </span>
            <input
              type="text"
              placeholder="Search product name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${inputClass} pl-10`}
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className={inputClass}
          >
            <option value="">All Categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className={inputClass}
          >
            <option value="">All Status</option>
            <option value="1">Active</option>
            <option value="0">Inactive</option>
          </select>
        </div>
      </div>

      {/* Product Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-2 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-semibold text-gray-800">All Products</h3>
            <p className="mt-1 text-xs text-gray-400">
              Showing {filteredProducts.length} products on this page
            </p>
          </div>

          <span className="text-xs font-medium text-gray-400">
            Page {page} of {lastPage}
          </span>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="mb-3 h-8 w-8 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600"></div>
            <p className="text-sm text-gray-500">Loading products...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-gray-50">
                <tr className="text-xs uppercase tracking-wider text-gray-500">
                  <th className="px-5 py-4 font-semibold">Product</th>
                  <th className="px-5 py-4 font-semibold">Category</th>
                  <th className="px-5 py-4 font-semibold">Price</th>
                  <th className="px-5 py-4 font-semibold">Stock</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 text-center font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredProducts.length > 0 ? (
                  filteredProducts.map((product) => (
                    <tr
                      key={product.id}
                      className="transition hover:bg-gray-50"
                    >
                      {/* Product */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {product.image_url ? (
                            <img
                              src={product.image_url}
                              alt={product.name}
                              className="h-12 w-12 rounded-xl border border-gray-100 object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 text-xl">
                              📦
                            </div>
                          )}

                          <div>
                            <p className="font-semibold text-gray-800">
                              {product.name}
                            </p>
                            <p className="mt-1 text-xs text-gray-400">
                              {product.slug}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-5 py-4">
                        <span className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600">
                          {product.category?.name || "-"}
                        </span>
                      </td>

                      {/* Price */}
                      <td className="px-5 py-4 font-semibold text-gray-800">
                        {formatPrice(product.price)}
                      </td>

                      {/* Stock */}
                      <td className="px-5 py-4">
                        <span
                          className={`font-semibold ${
                            Number(product.stock) === 0
                              ? "text-red-600"
                              : Number(product.stock) < 10
                                ? "text-orange-500"
                                : "text-gray-700"
                          }`}
                        >
                          {product.stock}
                        </span>
                        <p className="mt-1 text-xs text-gray-400">
                          {Number(product.stock) === 0
                            ? "Out of stock"
                            : Number(product.stock) < 10
                              ? "Low stock"
                              : "In stock"}
                        </p>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                            product.is_active
                              ? "bg-green-50 text-green-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              product.is_active ? "bg-green-500" : "bg-red-500"
                            }`}
                          ></span>
                          {product.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openEditModal(product)}
                            className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => toggleStatus(product.id)}
                            className="rounded-lg bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-600 transition hover:bg-orange-100"
                          >
                            {product.is_active ? "Deactivate" : "Activate"}
                          </button>

                          <button
                            onClick={() => confirmDeleteProduct(product.id)}
                            className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="px-5 py-16 text-center">
                      <div className="text-4xl">📦</div>
                      <h3 className="mt-3 font-semibold text-gray-700">
                        No products found
                      </h3>
                      <p className="mt-1 text-sm text-gray-400">
                        Try changing your search or filter.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-col justify-between gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs text-gray-400">
            Page {page} of {lastPage}
          </p>

          <div className="flex items-center gap-2">
            <button
              disabled={page === 1 || loading}
              onClick={() => setPage((prev) => prev - 1)}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <button
              disabled={page === lastPage || loading}
              onClick={() => setPage((prev) => prev + 1)}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            {/* Modal Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-gray-800">
                  {editingId ? "Edit Product" : "Add New Product"}
                </h2>
                <p className="mt-1 text-xs text-gray-400">
                  Enter your product information below.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition hover:bg-gray-200"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Product Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  placeholder="Enter product name"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Product Slug *
                </label>
                <input
                  type="text"
                  name="slug"
                  value={form.slug}
                  onChange={handleChange}
                  required
                  placeholder="example-product-name"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Category *
                </label>
                <select
                  name="category_id"
                  value={form.category_id}
                  onChange={handleChange}
                  required
                  className={inputClass}
                >
                  <option value="">Select Category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Description
                </label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows="4"
                  placeholder="Enter product description..."
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    name="price"
                    value={form.price}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    required
                    placeholder="0.00"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Available Stock *
                  </label>
                  <input
                    type="number"
                    name="stock"
                    value={form.stock}
                    onChange={handleChange}
                    min="0"
                    required
                    placeholder="0"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Product Image URL
                </label>
                <input
                  type="url"
                  name="image_url"
                  value={form.image_url}
                  onChange={handleChange}
                  placeholder="https://example.com/product.jpg"
                  className={inputClass}
                />

                {form.image_url && (
                  <div className="mt-3">
                    <p className="mb-2 text-xs text-gray-400">Image Preview</p>
                    <img
                      src={form.image_url}
                      alt="Product preview"
                      className="h-24 w-24 rounded-xl border border-gray-200 object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-100 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Product"
                      : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reusable Delete Confirmation */}
      <ConfirmDialog
        isOpen={showDeleteDialog}
        title="Delete Product"
        message="Are you sure you want to delete this product? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={deleteProduct}
        onClose={() => {
          if (!deleting) {
            setShowDeleteDialog(false);
            setSelectedProductId(null);
          }
        }}
        loading={deleting}
      />
    </div>
  );
}

export default Products;
