<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreOrderRequest;
use App\Http\Requests\UpdateOrderStatusRequest;
use App\Http\Requests\UpdatePaymentStatusRequest;
use App\Http\Resources\OrderResource;
use App\Http\Resources\PaymentResource;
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
    public function store(StoreOrderRequest $request)
    {
        $validated = $request->validated();
        $user = $request->user();

        $order = DB::transaction(function () use ($user, $validated) {

            $address = $user->addresses()
                ->lockForUpdate()
                ->findOrFail($validated['address_id']);

            $cart = $user->cart()
                ->lockForUpdate()
                ->first();

            if (!$cart) {
                throw ValidationException::withMessages([
                    'cart' => ['Your cart is empty.'],
                ]);
            }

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

            $subtotalPaise = 0;
            $orderItems = [];

            foreach ($cartItems as $cartItem) {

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

                if ($cartItem->quantity > $product->stock) {
                    throw ValidationException::withMessages([
                        'stock' => [
                            "Not enough stock for {$product->name}.",
                        ],
                    ]);
                }

                $unitPricePaise = (int) round(
                    (float) $product->price * 100
                );

                $lineTotalPaise = $unitPricePaise * $cartItem->quantity;

                $subtotalPaise += $lineTotalPaise;

                $product->decrement('stock', $cartItem->quantity);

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

            $totalAmountPaise = $subtotalPaise
                + $shippingAmountPaise
                - $discountAmountPaise;

            $subtotal = number_format(
                $subtotalPaise / 100, 2, '.', ''
            );

            $shippingAmount = number_format(
                $shippingAmountPaise / 100, 2, '.', ''
            );

            $discountAmount = number_format(
                $discountAmountPaise / 100, 2, '.', ''
            );

            $totalAmount = number_format(
                $totalAmountPaise / 100, 2, '.', ''
            );

            $order = Order::create([
                'user_id' => $user->id,
                'address_id' => $address->id,
                'order_number' => 'ORD-' . strtoupper(Str::random(12)),
                'status' => Order::STATUS_PENDING,
                'subtotal' => $subtotal,
                'shipping_amount' => $shippingAmount,
                'total_amount' => $totalAmount,

                'delivery_name' => $address->full_name,
                'delivery_phone' => $address->phone,
                'delivery_address_line1' => $address->address_line1,
                'delivery_address_line2' => $address->address_line2,
                'delivery_city' => $address->city,
                'delivery_state' => $address->state,
                'delivery_postal_code' => $address->postal_code,
                'delivery_country' => $address->country,
            ]);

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

            $cart->items()->delete();

            return $order;

        }, 3);

        $order->load(['items', 'payment']);

        return response()->json([
            'success' => true,
            'message' => 'Order created successfully.',
            'data' => new OrderResource($order),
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

        $orders->getCollection()->transform(function ($order) {
            return (new OrderResource($order))->resolve();
        });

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
            'data' => new OrderResource($order),
        ]);
    }

    // Cancel customer order
    public function cancel(Request $request, int $id)
    {
        $user = $request->user();

        DB::transaction(function () use ($user, $id) {

            $order = $user->orders()
                ->lockForUpdate()
                ->findOrFail($id);

            if ($order->status !== Order::STATUS_PENDING) {
                throw ValidationException::withMessages([
                    'order' => [
                        'Only pending orders can be cancelled.',
                    ],
                ]);
            }

            $payment = $order->payment()
                ->lockForUpdate()
                ->firstOrFail();

            $orderItems = $order->items()
                ->orderBy('product_id')
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            foreach ($orderItems as $orderItem) {

                if (!$orderItem->product_id) {
                    continue;
                }

                $product = Product::whereKey($orderItem->product_id)
                    ->lockForUpdate()
                    ->first();

                if ($product) {
                    $product->increment(
                        'stock',
                        $orderItem->quantity
                    );
                }
            }

            $order->update([
                'status' => Order::STATUS_CANCELLED,
            ]);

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
    public function updateStatus(UpdateOrderStatusRequest $request, int $id)
    {
        if (!$request->user()->is_admin) {
            return response()->json([
                'success' => false,
                'message' => 'You are not authorized to update order status.',
            ], 403);
        }

        $validated = $request->validated();

        $order = DB::transaction(function () use ($id, $validated) {

            $order = Order::lockForUpdate()->findOrFail($id);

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

            $order->update([
                'status' => $validated['status'],
            ]);

            return $order;

        }, 3);

        return response()->json([
            'success' => true,
            'message' => 'Order status updated successfully.',
            'data' => new OrderResource($order),
        ]);
    }

    // Update payment status (Admin only)
    public function updatePaymentStatus(
        UpdatePaymentStatusRequest $request,
        int $orderId
    ) {
        if (!$request->user()->is_admin) {
            return response()->json([
                'success' => false,
                'message' => 'You are not authorized to update payment status.',
            ], 403);
        }

        $validated = $request->validated();

        $payment = DB::transaction(function () use ($orderId, $validated) {

            $order = Order::lockForUpdate()->findOrFail($orderId);

            if ($order->status !== Order::STATUS_DELIVERED) {
                throw ValidationException::withMessages([
                    'order' => [
                        'Payment can only be marked as paid after delivery.',
                    ],
                ]);
            }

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

            $payment->update([
                'payment_status' => $validated['payment_status'],
            ]);

            return $payment;

        }, 3);

        return response()->json([
            'success' => true,
            'message' => 'Payment status updated successfully.',
            'data' => new PaymentResource($payment),
        ]);
    }

    // Display all orders (Admin only)
    public function adminIndex(Request $request)
    {
        $query = Order::with([
            'user',
            'items',
            'payment',
        ]);

        if ($request->filled('search')) {
            $search = $request->search;

            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'LIKE', "%{$search}%")
                    ->orWhereHas('user', function ($userQuery) use ($search) {
                        $userQuery->where('name', 'LIKE', "%{$search}%");
                    });
            });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('payment_status')) {
            $query->whereHas('payment', function ($paymentQuery) use ($request) {
                $paymentQuery->where(
                    'payment_status',
                    $request->payment_status
                );
            });
        }

        $orders = $query->latest()->paginate(10);

        $orders->getCollection()->transform(function ($order) {
            return (new OrderResource($order))->resolve();
        });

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
            'data' => new OrderResource($order),
        ]);
    }
}
