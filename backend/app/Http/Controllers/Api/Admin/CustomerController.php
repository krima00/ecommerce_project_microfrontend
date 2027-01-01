<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\CustomerIndexRequest;
use App\Http\Resources\CustomerResource;
use App\Models\User;

class CustomerController extends Controller
{
    // Get all customers
    public function index(CustomerIndexRequest $request)
    {
        $validated = $request->validated();

        $customers = User::query()
            ->where('is_admin', false)
            ->withCount('orders')
            ->when($validated['search'] ?? null, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->paginate(10);

        $customers->getCollection()->transform(function ($customer) {
            return (new CustomerResource($customer))->resolve();
        });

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
                'customer' => new CustomerResource($customer),

                'total_spent' => number_format(
                    (float) $totalSpent,
                    2,
                    '.',
                    ''
                ),
            ],
        ]);
    }
}
