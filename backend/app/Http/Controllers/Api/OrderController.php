<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    // Create order from cart
    public function store(Request $request)
    {
        $validated = $request->validate([
            'address_id' => ['required', 'integer', 'exists:addresses,id'],
        ]);

        $user = $request->user();

        $order = DB::transaction(function () use ($user, $validated) {

            // Get and lock customer's address
            $address = $user->addresses()
                ->lockForUpdate()
                ->findOrFail($validated['address_id']);

            // Lock customer's cart
            $cart = $user->cart()
                ->lockForUpdate()
                ->first();

            if (!$cart) {
                throw ValidationException::withMessages([
                    'cart' => ['Your cart is empty.'],
                ]);
            }

            // Lock cart items in a consistent product order
            $cartItems = $cart->items()
                ->orderBy('product_id')
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            if ($cartItems->isEmpty()) {
                throw ValidationException::withMessages([
                    'cart' => ['Your cart is empty.'],
                ]);
            }

            // Calculate amounts in paise
            $subtotalPaise = 0;

            $orderItems = [];

            foreach ($cartItems as $cartItem) {

                // Lock product to prevent stock race conditions
                $product = Product::whereKey($cartItem->product_id)
                    ->lockForUpdate()
                    ->first();

                if (!$product || !$product->is_active) {
                    throw ValidationException::withMessages([
                        'product' => [
                            'A product in your cart is unavailable.',
                        ],
                    ]);
                }

                // Check available stock
                if ($cartItem->quantity > $product->stock) {
                    throw ValidationException::withMessages([
                        'stock' => [
                            "Not enough stock for {$product->name}.",
                        ],
                    ]);
                }

                // Convert product price into paise
                $unitPricePaise = (int) round(
                    (float) $product->price * 100
                );

                // Calculate line total
                $lineTotalPaise = $unitPricePaise * $cartItem->quantity;

                $subtotalPaise += $lineTotalPaise;

                // Reduce stock inside transaction
                $product->decrement('stock', $cartItem->quantity);

                // Prepare order item
                $orderItems[] = [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'unit_price' => $product->price,
                    'quantity' => $cartItem->quantity,
                    'line_total' => number_format(
                        $lineTotalPaise / 100,
                        2,
                        '.',
                        ''
                    ),
                ];
            }

            // Shipping charges: ₹50
            $shippingAmountPaise = 5000;

            // Discount: ₹0
            $discountAmountPaise = 0;

            // Calculate final amount in paise
            $totalAmountPaise = $subtotalPaise
                + $shippingAmountPaise
                - $discountAmountPaise;

            // Convert amounts into rupees for database storage
            $subtotal = number_format(
                $subtotalPaise / 100,
                2,
                '.',
                ''
            );

            $shippingAmount = number_format(
                $shippingAmountPaise / 100,
                2,
                '.',
                ''
            );

            $discountAmount = number_format(
                $discountAmountPaise / 100,
                2,
                '.',
                ''
            );

            $totalAmount = number_format(
                $totalAmountPaise / 100,
                2,
                '.',
                ''
            );

            // Create order
            $order = Order::create([
                'user_id' => $user->id,
                'address_id' => $address->id,
                'order_number' => 'ORD-' . strtoupper(Str::random(12)),
                'status' => Order::STATUS_PENDING,

                'subtotal' => $subtotal,
                'shipping_amount' => $shippingAmount,
                'total_amount' => $totalAmount,

                // Save delivery address snapshot
                'delivery_name' => $address->full_name,
                'delivery_phone' => $address->phone,
                'delivery_address_line1' => $address->address_line1,
                'delivery_address_line2' => $address->address_line2,
                'delivery_city' => $address->city,
                'delivery_state' => $address->state,
                'delivery_postal_code' => $address->postal_code,
                'delivery_country' => $address->country,
            ]);

            // Create order items
            $order->items()->createMany($orderItems);

            // Create manual COD payment record
            Payment::create([
                'order_id' => $order->id,
                'subtotal' => $subtotal,
                'shipping_amount' => $shippingAmount,
                'discount_amount' => $discountAmount,
                'total_amount' => $totalAmount,
                'payment_method' => Payment::METHOD_COD,
                'payment_status' => Payment::STATUS_PENDING,
            ]);

            // Clear cart after successful order creation
            $cart->items()->delete();

            return $order;

        }, 3);

        return response()->json([
            'success' => true,
            'message' => 'Order created successfully.',
            'data' => $order->load(['items', 'payment']),
        ], 201);
    }

    // Display all customer orders
    public function index(Request $request)
    {
        $orders = $request->user()
            ->orders()
            ->with(['items', 'payment'])
            ->latest()
            ->paginate(10);

        return response()->json([
            'success' => true,
            'message' => 'Orders retrieved successfully.',
            'data' => $orders,
        ]);
    }

    // Display single order details
    public function show(Request $request, int $id)
    {
        $order = $request->user()
            ->orders()
            ->with(['items', 'address', 'payment'])
            ->findOrFail($id);

        return response()->json([
            'success' => true,
            'message' => 'Order details retrieved successfully.',
            'data' => $order,
        ]);
    }

    // Cancel customer order
    public function cancel(Request $request, int $id)
    {
        $user = $request->user();

        DB::transaction(function () use ($user, $id) {

            // Get and lock customer's order
            $order = $user->orders()
                ->lockForUpdate()
                ->findOrFail($id);

            // Only pending orders can be cancelled
            if ($order->status !== Order::STATUS_PENDING) {
                throw ValidationException::withMessages([
                    'order' => [
                        'Only pending orders can be cancelled.',
                    ],
                ]);
            }

            // Lock payment record
            $payment = $order->payment()
                ->lockForUpdate()
                ->firstOrFail();

            // Get order items
            $orderItems = $order->items()
                ->orderBy('product_id')
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            foreach ($orderItems as $orderItem) {

                // Product might have been deleted
                if (!$orderItem->product_id) {
                    continue;
                }

                // Lock product
                $product = Product::whereKey($orderItem->product_id)
                    ->lockForUpdate()
                    ->first();

                if ($product) {
                    // Restore product stock
                    $product->increment(
                        'stock',
                        $orderItem->quantity
                    );
                }
            }

            // Update order status
            $order->update([
                'status' => Order::STATUS_CANCELLED,
            ]);

            // Update payment status
            $payment->update([
                'payment_status' => Payment::STATUS_CANCELLED,
            ]);

        }, 3);

        return response()->json([
            'success' => true,
            'message' => 'Order cancelled successfully. Product stock has been restored.',
        ]);
    }

    // Update order status (Admin only)
    public function updateStatus(Request $request, int $id)
    {
        // Check administrator access
        if (!$request->user()->is_admin) {
            return response()->json([
                'success' => false,
                'message' => 'You are not authorized to update order status.',
            ], 403);
        }

        // Validate new status
        $validated = $request->validate([
            'status' => [
                'required',
                'in:confirmed,processing,shipped,delivered',
            ],
        ]);

        $order = DB::transaction(function () use ($id, $validated) {

            // Lock order while updating
            $order = Order::lockForUpdate()->findOrFail($id);

            // Allowed status transitions
            $allowedTransitions = [
                Order::STATUS_PENDING => Order::STATUS_CONFIRMED,
                Order::STATUS_CONFIRMED => Order::STATUS_PROCESSING,
                Order::STATUS_PROCESSING => Order::STATUS_SHIPPED,
                Order::STATUS_SHIPPED => Order::STATUS_DELIVERED,
            ];

            $expectedStatus = $allowedTransitions[$order->status] ?? null;

            if ($expectedStatus !== $validated['status']) {
                throw ValidationException::withMessages([
                    'status' => [
                        "Order cannot move from {$order->status} to {$validated['status']}.",
                    ],
                ]);
            }

            // Update order status
            $order->update([
                'status' => $validated['status'],
            ]);

            return $order;

        }, 3);

        return response()->json([
            'success' => true,
            'message' => 'Order status updated successfully.',
            'data' => $order,
        ]);
    }

    // Update payment status (Admin only)
    public function updatePaymentStatus(Request $request, int $orderId)
    {
        // Check administrator access
        if (!$request->user()->is_admin) {
            return response()->json([
                'success' => false,
                'message' => 'You are not authorized to update payment status.',
            ], 403);
        }

        // Validate payment status
        $validated = $request->validate([
            'payment_status' => [
                'required',
                'in:paid',
            ],
        ]);

        $payment = DB::transaction(function () use ($orderId, $validated) {

            // Lock order
            $order = Order::lockForUpdate()->findOrFail($orderId);

            // Payment can be collected only after delivery
            if ($order->status !== Order::STATUS_DELIVERED) {
                throw ValidationException::withMessages([
                    'order' => [
                        'Payment can only be marked as paid after delivery.',
                    ],
                ]);
            }

            // Lock payment record
            $payment = $order->payment()
                ->lockForUpdate()
                ->firstOrFail();

            if ($payment->payment_status !== Payment::STATUS_PENDING) {
                throw ValidationException::withMessages([
                    'payment_status' => [
                        'Only pending payments can be marked as paid.',
                    ],
                ]);
            }

            // Update payment status
            $payment->update([
                'payment_status' => $validated['payment_status'],
            ]);

            return $payment;

        }, 3);

        return response()->json([
            'success' => true,
            'message' => 'Payment status updated successfully.',
            'data' => $payment,
        ]);
    }


    public function adminIndex(Request $request)
    {
        $query = Order::with([
            'user',
            'items',
            'payment',
        ]);

        // Search by order number or customer name
        if ($request->filled('search')) {
            $search = $request->search;

            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'LIKE', "%{$search}%")
                    ->orWhereHas('user', function ($userQuery) use ($search) {
                        $userQuery->where('name', 'LIKE', "%{$search}%");
                    });
            });
        }

        // Filter by order status
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        // Filter by payment status
        if ($request->filled('payment_status')) {
            $query->whereHas('payment', function ($paymentQuery) use ($request) {
                $paymentQuery->where(
                    'payment_status',
                    $request->payment_status
                );
            });
        }

        $orders = $query->latest()->paginate(10);

        return response()->json([
            'success' => true,
            'data' => $orders,
        ]);
    }


    // Display particular order details (Admin only)
    public function adminShow(int $id)
    {
        $order = Order::with([
            'user',
            'items',
            'payment',
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'message' => 'Order details retrieved successfully.',
            'data' => $order,
        ]);
    }



}