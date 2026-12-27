<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PaymentController extends Controller
{
    // Display payment details for a customer order
    public function show(Request $request, int $orderId)
    {
        // Get only the logged-in customer's order
        $order = $request->user()
            ->orders()
            ->with('payment')
            ->findOrFail($orderId);

        // Check whether payment record exists
        if (!$order->payment) {
            return response()->json([
                'success' => false,
                'message' => 'Payment details not found.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Payment details retrieved successfully.',
            'data' => [
                'order_number' => $order->order_number,
                'subtotal' => $order->payment->subtotal,
                'shipping_amount' => $order->payment->shipping_amount,
                'discount_amount' => $order->payment->discount_amount,
                'total_amount' => $order->payment->total_amount,
                'payment_method' => $order->payment->payment_method,
                'payment_status' => $order->payment->payment_status,
            ],
        ]);
    }

    // Display all payments for Admin
    public function adminIndex(Request $request)
    {
        $payments = Payment::with(['order.user'])
            ->when($request->search, function ($query, $search) {
                $query->whereHas('order', function ($orderQuery) use ($search) {
                    $orderQuery->where(
                        'order_number',
                        'like',
                        "%{$search}%"
                    );
                });
            })
            ->when($request->status, function ($query, $status) {
                $query->where('payment_status', $status);
            })
            ->latest()
            ->paginate(10);

        return response()->json([
            'success' => true,
            'message' => 'Payments retrieved successfully.',
            'data' => $payments,
        ]);
    }

    // Mark a payment as paid for Admin
    public function adminMarkPaid($id)
    {
        return DB::transaction(function () use ($id) {

            $payment = Payment::with('order')
                ->lockForUpdate()
                ->findOrFail($id);

            // Only pending payments can be marked as paid
            if ($payment->payment_status !== Payment::STATUS_PENDING) {
                return response()->json([
                    'success' => false,
                    'message' => 'Only pending payments can be marked as paid.',
                ], 422);
            }

            // Order must be delivered before payment is marked paid
            if ($payment->order->status !== Order::STATUS_DELIVERED) {
                return response()->json([
                    'success' => false,
                    'message' => 'Payment can only be marked as paid after order delivery.',
                ], 422);
            }

            $payment->update([
                'payment_status' => Payment::STATUS_PAID,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Payment marked as paid successfully.',
                'data' => $payment,
            ]);
        });
    }
}
