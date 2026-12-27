<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    // Get all customers
    public function index(Request $request)
    {
        $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
        ]);

        $customers = User::query()
            ->where('is_admin', false)
            ->withCount('orders')
            ->when($request->search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->paginate(10);

        return response()->json([
            'success' => true,
            'message' => 'Customers retrieved successfully.',
            'data' => $customers,
        ]);
    }

    // Get customer details and order history
    public function show($id)
    {
        $customer = User::query()
            ->where('is_admin', false)
            ->with([
                'addresses',
                'orders' => function ($query) {
                    $query->with(['items', 'payment'])
                        ->latest();
                },
            ])
            ->withCount('orders')
            ->findOrFail($id);

        // Calculate spending from delivered orders only
        $totalSpent = $customer->orders
            ->where('status', 'delivered')
            ->sum('total_amount');

        return response()->json([
            'success' => true,
            'message' => 'Customer details retrieved successfully.',
            'data' => [
                'customer' => $customer,
                'total_spent' => number_format((float) $totalSpent, 2, '.', ''),
            ],
        ]);
    }
}
