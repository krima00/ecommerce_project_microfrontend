import { useEffect, useState } from "react";
import axios from "axios";
import ConfirmDialog from "../../shared/ConfirmDialog";

const API_URL = "http://127.0.0.1:8000/api";

const emptyForm = {
  name: "",
  slug: "",
  description: "",
};

function Categories() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);

  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const token = localStorage.getItem("auth_token");

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
  };

  // Fetch categories
  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        `${API_URL}/admin/categories?page=${page}`,
        { headers },
      );

      setCategories(response.data.data.data);
      setLastPage(response.data.data.last_page);
    } catch (error) {
      setError(error.response?.data?.message || "Unable to load categories.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [page]);

  // Handle form fields
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // Open add modal
  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  };

  // Open edit modal
  const openEditModal = (category) => {
    setEditingId(category.id);

    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description || "",
    });

    setError("");
    setShowModal(true);
  };

  // Save category
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      if (editingId) {
        await axios.put(`${API_URL}/admin/categories/${editingId}`, form, {
          headers,
        });
      } else {
        await axios.post(`${API_URL}/admin/categories`, form, { headers });
      }

      setShowModal(false);
      setForm(emptyForm);
      fetchCategories();
    } catch (error) {
      setError(error.response?.data?.message || "Unable to save category.");
    } finally {
      setSaving(false);
    }
  };

  // Open Delete Confirmation
  const confirmDeleteCategory = (id) => {
    setSelectedCategoryId(id);
    setShowDeleteDialog(true);
  };

  // Delete category
  const deleteCategory = async () => {
    try {
      setDeleting(true);
      setError("");

      await axios.delete(
        `${API_URL}/admin/categories/${selectedCategoryId}`,
        { headers }
      );

      setShowDeleteDialog(false);
      setSelectedCategoryId(null);

      if (categories.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        fetchCategories();
      }
    } catch (error) {
      setError(error.response?.data?.message || "Unable to delete category.");
    } finally {
      setDeleting(false);
    }
  };

  // Search current page
  const filteredCategories = categories.filter((category) =>
    category.name.toLowerCase().includes(search.toLowerCase()),
  );

  const totalProducts = categories.reduce(
    (total, category) => total + Number(category.products_count || 0),
    0,
  );

  const totalCategories = categories.length;

  const totalWithProducts = categories.filter(
    (category) => Number(category.products_count || 0) > 0,
  ).length;

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50";

  return (
    <div className="min-h-screen space-y-6 bg-gray-50/70 p-4 md:p-7">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-gray-400">
            <span>Dashboard</span>
            <span>/</span>
            <span className="font-medium text-indigo-600">Categories</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
            Manage Categories
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Organize and manage your store product categories.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700"
        >
          <span className="text-lg">+</span>
          Add Category
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Categories on Page
              </p>
              <h2 className="mt-2 text-2xl font-bold text-gray-900">
                {totalCategories}
              </h2>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-2xl">
              🗂️
            </div>
          </div>
          <p className="mt-2 text-xs text-gray-400">
            Categories currently loaded
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Products on Page
              </p>
              <h2 className="mt-2 text-2xl font-bold text-gray-900">
                {totalProducts}
              </h2>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-50 text-2xl">
              📦
            </div>
          </div>
          <p className="mt-2 text-xs text-gray-400">
            Products across these categories
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Categories With Products
              </p>
              <h2 className="mt-2 text-2xl font-bold text-gray-900">
                {totalWithProducts}
              </h2>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-2xl">
              ✓
            </div>
          </div>
          <p className="mt-2 text-xs text-gray-400">
            Categories containing products
          </p>
        </div>
      </div>

      {/* Categories Table Card */}
      <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm">
        {/* Table Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 md:flex-row md:items-center md:p-6">
          <div>
            <h2 className="font-bold text-gray-900">All Categories</h2>
            <p className="mt-1 text-xs text-gray-400">
              View, edit and organize your product categories.
            </p>
          </div>

          <div className="relative w-full md:max-w-xs">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
              🔍
            </span>

            <input
              type="text"
              placeholder="Search category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-50"
            />
          </div>
        </div>

        {/* Error */}
        {error && !showModal && (
          <div className="mx-5 mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 md:mx-6">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
              <p className="mt-3 text-sm text-gray-500">
                Loading categories...
              </p>
            </div>
          ) : (
            <table className="w-full min-w-[750px] text-left">
              <thead className="bg-gray-50">
                <tr className="text-xs uppercase tracking-wider text-gray-500">
                  <th className="px-6 py-4 font-semibold">Category</th>
                  <th className="px-6 py-4 font-semibold">Slug</th>
                  <th className="px-6 py-4 font-semibold">Products</th>
                  <th className="px-6 py-4 font-semibold">Description</th>
                  <th className="px-6 py-4 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredCategories.length > 0 ? (
                  filteredCategories.map((category) => (
                    <tr
                      key={category.id}
                      className="transition hover:bg-gray-50/80"
                    >
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 font-bold text-indigo-600">
                            {category.name.charAt(0).toUpperCase()}
                          </div>

                          <div>
                            <p className="font-semibold text-gray-800">
                              {category.name}
                            </p>
                            <p className="mt-1 text-xs text-gray-400">
                              Category #{category.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-5">
                        <span className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600">
                          {category.slug}
                        </span>
                      </td>

                      <td className="px-6 py-5">
                        <span className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                          {category.products_count || 0} Products
                        </span>
                      </td>

                      <td className="max-w-xs px-6 py-5">
                        <p className="truncate text-sm text-gray-500">
                          {category.description || "No description"}
                        </p>
                      </td>

                      <td className="px-6 py-5">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openEditModal(category)}
                            className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => confirmDeleteCategory(category.id)}
                            className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="px-6 py-16 text-center">
                      <div className="text-4xl">🗂️</div>
                      <p className="mt-3 font-semibold text-gray-700">
                        No categories found
                      </p>
                      <p className="mt-1 text-sm text-gray-400">
                        Try another search or add a new category.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        <div className="flex flex-col justify-between gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center md:px-6">
          <p className="text-sm text-gray-500">
            Page <span className="font-semibold text-gray-800">{page}</span> of{" "}
            <span className="font-semibold text-gray-800">{lastPage}</span>
          </p>

          <div className="flex gap-2">
            <button
              disabled={page === 1 || loading}
              onClick={() => setPage(page - 1)}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ← Previous
            </button>

            <button
              disabled={page === lastPage || loading}
              onClick={() => setPage(page + 1)}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-gray-950/50 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-xl">
                  🗂️
                </div>

                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    {editingId ? "Edit Category" : "Add New Category"}
                  </h2>
                  <p className="mt-0.5 text-xs text-gray-400">
                    Enter your category information below.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
              >
                ×
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Category Name <span className="text-red-500">*</span>
                </label>

                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter category name"
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Slug <span className="text-red-500">*</span>
                </label>

                <input
                  type="text"
                  name="slug"
                  value={form.slug}
                  onChange={handleChange}
                  placeholder="example-category"
                  required
                  className={inputClass}
                />

                <p className="mt-1.5 text-xs text-gray-400">
                  A URL-friendly identifier for this category.
                </p>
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
                  placeholder="Write a short category description..."
                  className={`${inputClass} resize-none`}
                />
              </div>

              {/* Modal Footer */}
              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setError("");
                  }}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Category"
                      : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showDeleteDialog}
        title="Delete Category"
        message="Are you sure you want to delete this category? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={deleteCategory}
        onClose={() => {
          if (!deleting) {
            setShowDeleteDialog(false);
            setSelectedCategoryId(null);
          }
        }}
        loading={deleting}
      />
    </div>
  );
}

export default Categories;
