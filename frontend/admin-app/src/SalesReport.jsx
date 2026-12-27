import { useEffect, useState } from "react";
import axios from "axios";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const API_URL = "http://127.0.0.1:8000/api";

export default function SalesReport() {
  const [report, setReport] = useState(null);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchReport = async (filters = {}) => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("auth_token");

      const response = await axios.get(`${API_URL}/admin/sales-report`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: {
          from_date: filters.fromDate || undefined,
          to_date: filters.toDate || undefined,
        },
      });

      setReport(response.data.data);
    } catch (error) {
      setError(error.response?.data?.message || "Unable to load sales report.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  const handleFilter = (e) => {
    e.preventDefault();

    if (fromDate && toDate && fromDate > toDate) {
      setError("From date cannot be greater than To date.");
      return;
    }

    fetchReport({ fromDate, toDate });
  };

  const resetFilters = () => {
    setFromDate("");
    setToDate("");
    fetchReport();
  };

  const formatAmount = (amount) =>
    Number(amount || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
    });

  const monthlyData = report?.monthly_revenue || [];

  const totalRevenue = Number(report?.total_revenue || 0);
  const deliveredOrders = Number(report?.delivered_orders || 0);
  const pendingOrders = Number(report?.pending_orders || 0);

  const averageOrderValue =
    deliveredOrders > 0 ? totalRevenue / deliveredOrders : 0;

  const chartData = {
    labels: monthlyData.map(
      (item) => `${item.year}-${String(item.month).padStart(2, "0")}`,
    ),
    datasets: [
      {
        label: "Revenue (₹)",
        data: monthlyData.map((item) => Number(item.revenue || 0)),
        backgroundColor: "#6366f1",
        hoverBackgroundColor: "#4f46e5",
        borderRadius: 7,
        maxBarThickness: 55,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        callbacks: {
          label: (context) => `Revenue: ${formatAmount(context.raw)}`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: "#f1f5f9",
        },
        ticks: {
          callback: (value) => `₹${Number(value).toLocaleString("en-IN")}`,
        },
      },
      x: {
        grid: {
          display: false,
        },
      },
    },
  };

  // Export monthly revenue data as CSV
  const exportReport = () => {
    if (!monthlyData.length) return;

    const rows = [
      ["Year", "Month", "Revenue"],
      ...monthlyData.map((item) => [item.year, item.month, item.revenue]),
    ];

    const csvContent = rows
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "monthly-sales-report.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-sm text-gray-400 mb-1">Dashboard / Sales Report</p>

          <h1 className="text-2xl font-bold text-gray-800">
            Sales & Revenue Report
          </h1>

          <p className="text-gray-500 text-sm mt-1">
            Monitor your store's sales and order performance.
          </p>
        </div>

        <button
          onClick={exportReport}
          disabled={!monthlyData.length}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium disabled:opacity-40"
        >
          ↓ Export CSV
        </button>
      </div>

      {/* Date Filters */}
      <form
        onSubmit={handleFilter}
        className="bg-white rounded-xl shadow-sm border border-gray-100 p-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-end gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-600 mb-2">
              From Date
            </label>

            <input
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
            />
          </div>

          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-600 mb-2">
              To Date
            </label>

            <input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50"
            >
              Apply Filter
            </button>

            <button
              type="button"
              onClick={resetFilters}
              disabled={loading}
              className="border border-gray-200 px-5 py-2.5 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
            >
              Reset
            </button>
          </div>
        </div>
      </form>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-100 text-red-700 p-4 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="bg-white rounded-xl p-10 text-center text-gray-500">
          Loading sales report...
        </div>
      )}

      {/* Report */}
      {report && !loading && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {/* Revenue */}
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">Total Revenue</p>

                <span className="w-10 h-10 flex items-center justify-center rounded-lg bg-green-50 text-green-600 text-xl">
                  ₹
                </span>
              </div>

              <h2 className="text-2xl font-bold text-green-600 mt-3">
                {formatAmount(totalRevenue)}
              </h2>

              <p className="text-xs text-gray-400 mt-2">
                Based on selected report
              </p>
            </div>

            {/* Delivered */}
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">Delivered Orders</p>

                <span className="w-10 h-10 flex items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  ✓
                </span>
              </div>

              <h2 className="text-2xl font-bold text-blue-600 mt-3">
                {deliveredOrders}
              </h2>

              <p className="text-xs text-gray-400 mt-2">
                Successfully delivered
              </p>
            </div>

            {/* Pending */}
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">Pending Orders</p>

                <span className="w-10 h-10 flex items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                  ◷
                </span>
              </div>

              <h2 className="text-2xl font-bold text-amber-600 mt-3">
                {pendingOrders}
              </h2>

              <p className="text-xs text-gray-400 mt-2">
                Orders awaiting completion
              </p>
            </div>

            {/* Average Order Value */}
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">Average Order Value</p>

                <span className="w-10 h-10 flex items-center justify-center rounded-lg bg-purple-50 text-purple-600">
                  ↗
                </span>
              </div>

              <h2 className="text-2xl font-bold text-purple-600 mt-3">
                {formatAmount(averageOrderValue)}
              </h2>

              <p className="text-xs text-gray-400 mt-2">
                Revenue / delivered orders
              </p>
            </div>
          </div>

          {/* Monthly Revenue Chart */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">
                  Monthly Revenue
                </h2>

                <p className="text-sm text-gray-400 mt-1">
                  Revenue performance by month
                </p>
              </div>

              <span className="text-xs font-medium bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-full">
                Revenue Overview
              </span>
            </div>

            {monthlyData.length > 0 ? (
              <div className="h-80">
                <Bar data={chartData} options={chartOptions} />
              </div>
            ) : (
              <div className="h-64 flex flex-col items-center justify-center text-center">
                <span className="text-4xl mb-3">📊</span>

                <h3 className="font-semibold text-gray-700">
                  No revenue data available
                </h3>

                <p className="text-sm text-gray-400 mt-1">
                  Try selecting another date range.
                </p>
              </div>
            )}
          </div>

          {/* Monthly Revenue Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-5 border-b border-gray-100">
              <h2 className="font-semibold text-gray-800">
                Monthly Revenue Details
              </h2>

              <p className="text-sm text-gray-400 mt-1">
                Revenue breakdown for each month.
              </p>
            </div>

            {monthlyData.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                    <tr>
                      <th className="px-5 py-4">Year</th>
                      <th className="px-5 py-4">Month</th>
                      <th className="px-5 py-4">Revenue</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {monthlyData.map((item, index) => (
                      <tr
                        key={`${item.year}-${item.month}-${index}`}
                        className="hover:bg-gray-50"
                      >
                        <td className="px-5 py-4 text-gray-700">{item.year}</td>

                        <td className="px-5 py-4 text-gray-700">
                          {String(item.month).padStart(2, "0")}
                        </td>

                        <td className="px-5 py-4 font-semibold text-gray-800">
                          {formatAmount(item.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="p-8 text-center text-gray-400">
                No monthly records found.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
