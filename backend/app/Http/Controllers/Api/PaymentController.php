<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\PaymentResource;
use App\Models\Order;
use App\Models\Payment;
use Illuminate\Http\Request;
use Barryvdh\DomPDF\Facade\Pdf;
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
            'data' => new PaymentResource(
                $order->payment->load('order')
            ),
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

        // Transform payment data without losing pagination
        $payments->getCollection()->transform(function ($payment) {
            return (new PaymentResource($payment))->resolve();
        });

        return response()->json([
            'success' => true,
            'message' => 'Payments retrieved successfully.',
            'data' => $payments,
        ]);
    }

    // Admin marks payment as paid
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
                'data' => new PaymentResource($payment),
            ]);
        });
    }

    // Download customer payment receipt
    public function downloadReceipt(Request $request, int $orderId)
    {
        // Find only the logged-in customer's order
        $order = $request->user()
            ->orders()
            ->with(['items', 'payment', 'user'])
            ->findOrFail($orderId);

        // Check payment exists
        if (!$order->payment) {
            return response()->json([
                'success' => false,
                'message' => 'Payment details not found.',
            ], 404);
        }

        // Receipt is available only for paid payments
        if ($order->payment->payment_status !== Payment::STATUS_PAID) {
            return response()->json([
                'success' => false,
                'message' => 'Receipt is available only after payment is completed.',
            ], 422);
        }

        // Generate PDF
        $pdf = Pdf::loadView('pdf.payment-receipt', [
            'order' => $order,
            'payment' => $order->payment,
            'customer' => $order->user,
        ]);

        // Download PDF
        return $pdf->download(
            'receipt-' . $order->order_number . '.pdf'
        );
    }
}
