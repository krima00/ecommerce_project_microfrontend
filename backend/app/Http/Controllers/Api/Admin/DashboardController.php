<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    // Admin Dashboard Statistics
    public function index()
    {
        $totalOrders = Order::count();

        $totalProducts = Product::count();

        $totalCustomers = User::where('is_admin', false)->count();

        $pendingOrders = Order::where(
            'status',
            Order::STATUS_PENDING
        )->count();

        return response()->json([
            'success' => true,
            'data' => [
                'total_orders' => $totalOrders,
                'total_products' => $totalProducts,
                'total_customers' => $totalCustomers,
                'pending_orders' => $pendingOrders,
            ],
        ]);
    }

    // Admin Sales and Revenue Report
    public function salesReport(Request $request)
    {
        // Validate date filters
        $validated = $request->validate([
            'from_date' => ['nullable', 'date_format:Y-m-d'],
            'to_date' => [
                'nullable',
                'date_format:Y-m-d',
                'after_or_equal:from_date',
            ],
        ]);

        $fromDate = $validated['from_date'] ?? null;
        $toDate = $validated['to_date'] ?? null;

        // Get delivered orders within selected dates
        $ordersQuery = Order::where(
            'status',
            Order::STATUS_DELIVERED
        );

        if ($fromDate) {
            $ordersQuery->whereDate('created_at', '>=', $fromDate);
        }

        if ($toDate) {
            $ordersQuery->whereDate('created_at', '<=', $toDate);
        }

        // Calculate revenue and order count
        $totalRevenue = (clone $ordersQuery)->sum('total_amount');

        $deliveredOrders = (clone $ordersQuery)->count();

        // Get pending orders in selected dates
        $pendingQuery = Order::where(
            'status',
            Order::STATUS_PENDING
        );

        if ($fromDate) {
            $pendingQuery->whereDate('created_at', '>=', $fromDate);
        }

        if ($toDate) {
            $pendingQuery->whereDate('created_at', '<=', $toDate);
        }

        $pendingOrders = $pendingQuery->count();

        // Monthly revenue
        $monthlyRevenue = (clone $ordersQuery)
            ->selectRaw('YEAR(created_at) as year, MONTH(created_at) as month, SUM(total_amount) as revenue')
            ->groupBy(
                DB::raw('YEAR(created_at)'),
                DB::raw('MONTH(created_at)')
            )
            ->orderBy('year')
            ->orderBy('month')
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'total_revenue' => $totalRevenue,
                'delivered_orders' => $deliveredOrders,
                'pending_orders' => $pendingOrders,
                'monthly_revenue' => $monthlyRevenue,
                'filters' => [
                    'from_date' => $fromDate,
                    'to_date' => $toDate,
                ],
            ],
        ]);
    }
}
