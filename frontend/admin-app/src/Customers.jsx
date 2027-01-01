import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API_URL = "http://127.0.0.1:8000/api";

function Customers() {
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");

  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch customers
  const fetchCustomers = async (signal) => {
    const token = localStorage.getItem("auth_token");

    if (!token) {
      setCustomers([]);
      setError("Your session has expired. Please login again.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await axios.get(`${API_URL}/admin/customers`, {
        params: {
          search: search.trim() || undefined,
          page,
        },
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        signal,
      });

      // Validate API response
      const result = response.data?.data;

      if (!result || !Array.isArray(result.data)) {
        throw new Error("Invalid customers response from server.");
      }

      const validCustomers = result.data.filter(
        (customer) =>
          customer &&
          Number.isInteger(Number(customer.id)) &&
          Number(customer.id) > 0,
      );

      const responseLastPage = Number(result.last_page);

      setCustomers(validCustomers);
      setLastPage(
        Number.isInteger(responseLastPage) && responseLastPage >= 1
          ? responseLastPage
          : 1,
      );
    } catch (error) {
      if (error.code === "ERR_CANCELED") return;

      setCustomers([]);
      setError(
        error.response?.data?.message ||
          error.message ||
          "Unable to load customers.",
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    const controller = new AbortController();

    fetchCustomers(controller.signal);

    return () => {
      controller.abort();
    };
  }, [page, search]);

  // Search customers
  const handleSearch = (e) => {
    const value = e.target.value.slice(0, 100);

    setSearch(value);
    setPage(1);
  };

  // Format date safely
  const formatDate = (date) => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "N/A";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Safe customer values
  const getCustomerName = (customer) => {
    return typeof customer.name === "string" && customer.name.trim()
      ? customer.name.trim()
      : "Unknown Customer";
  };

  const getOrdersCount = (customer) => {
    const count = Number(customer.orders_count);

    return Number.isInteger(count) && count >= 0 ? count : 0;
  };

  // View customer details
  const handleViewDetails = (customerId) => {
    const id = Number(customerId);

    if (!Number.isInteger(id) || id <= 0) {
      setError("Invalid customer ID.");
      return;
    }

    navigate(`/customers/${id}`);
  };

  // Pagination
  const handlePrevious = () => {
    setPage((current) => Math.max(1, current - 1));
  };

  const handleNext = () => {
    setPage((current) => Math.min(lastPage, current + 1));
  };

  return (
    <div className="min-h-screen space-y-6 bg-gray-50/70 p-4 md:p-7">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-gray-400">
            <span>Dashboard</span>
            <span>/</span>
            <span className="font-medium text-indigo-600">Customers</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
            Manage Customers
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            View registered customers and their order information.
          </p>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Customers on Page
              </p>

              <h2 className="mt-2 text-2xl font-bold text-gray-900">
                {customers.length}
              </h2>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-2xl">
              👥
            </div>
          </div>

          <p className="mt-2 text-xs text-gray-400">
            Customers currently displayed
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Current Page</p>

              <h2 className="mt-2 text-2xl font-bold text-gray-900">
                {page} / {lastPage}
              </h2>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-2xl">
              📄
            </div>
          </div>

          <p className="mt-2 text-xs text-gray-400">
            Customer listing pagination
          </p>
        </div>
      </div>

      {/* Customers Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm">
        {/* Table Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 md:flex-row md:items-center md:p-6">
          <div>
            <h2 className="font-bold text-gray-900">All Customers</h2>

            <p className="mt-1 text-xs text-gray-400">
              Search and view your registered customers.
            </p>
          </div>

          <div className="relative w-full md:max-w-sm">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
              🔍
            </span>

            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={handleSearch}
              maxLength={100}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-50"
            />
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mx-5 mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 md:mx-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>{error}</span>

              <button
                type="button"
                onClick={() => fetchCustomers()}
                disabled={loading}
                className="rounded-lg bg-red-100 px-3 py-2 font-semibold hover:bg-red-200 disabled:opacity-50"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />

              <p className="mt-3 text-sm text-gray-500">Loading customers...</p>
            </div>
          ) : (
            <table className="w-full min-w-[750px] text-left">
              <thead className="bg-gray-50">
                <tr className="text-xs uppercase tracking-wider text-gray-500">
                  <th className="px-6 py-4 font-semibold">Customer</th>
                  <th className="px-6 py-4 font-semibold">Email Address</th>
                  <th className="px-6 py-4 font-semibold">Total Orders</th>
                  <th className="px-6 py-4 font-semibold">Registered</th>
                  <th className="px-6 py-4 text-right font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {customers.length > 0 ? (
                  customers.map((customer) => {
                    const name = getCustomerName(customer);

                    return (
                      <tr
                        key={customer.id}
                        className="transition hover:bg-gray-50/80"
                      >
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
                              {name.charAt(0).toUpperCase()}
                            </div>

                            <div>
                              <p className="font-semibold text-gray-800">
                                {name}
                              </p>

                              <p className="mt-1 text-xs text-gray-400">
                                Customer #{customer.id}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-5 text-sm text-gray-600">
                          {customer.email || "N/A"}
                        </td>

                        <td className="px-6 py-5">
                          <span className="inline-flex rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                            {getOrdersCount(customer)} Orders
                          </span>
                        </td>

                        <td className="px-6 py-5 text-sm text-gray-500">
                          {formatDate(customer.created_at)}
                        </td>

                        <td className="px-6 py-5 text-right">
                          <button
                            type="button"
                            onClick={() => handleViewDetails(customer.id)}
                            className="rounded-lg border border-indigo-100 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                          >
                            View Details →
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="5" className="px-6 py-16 text-center">
                      <div className="text-4xl">👥</div>

                      <p className="mt-3 font-semibold text-gray-700">
                        No customers found
                      </p>

                      <p className="mt-1 text-sm text-gray-400">
                        Try searching with another name or email.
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
              type="button"
              disabled={page <= 1 || loading}
              onClick={handlePrevious}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ← Previous
            </button>

            <button
              type="button"
              disabled={page >= lastPage || loading}
              onClick={handleNext}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Customers;
