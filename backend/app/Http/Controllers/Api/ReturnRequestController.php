<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreReturnRequest;
use App\Http\Requests\ApproveReturnRequest;
use App\Http\Requests\RejectReturnRequest;
use App\Http\Requests\MarkReturnReceivedRequest;
use App\Http\Requests\ProcessRefundRequest;
use App\Http\Resources\ReturnRequestResource;
use App\Http\Resources\RefundResource;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ReturnRequest;
use App\Models\Refund;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ReturnRequestController extends Controller
{
    // Customer submits a return request
    public function store(StoreReturnRequest $request, int $order)
    {
        $validated = $request->validated();

        $returnRequest = DB::transaction(function () use ($request, $order, $validated) {

            $orderRecord = Order::where('id', $order)
                ->where('user_id', $request->user()->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($orderRecord->status !== Order::STATUS_DELIVERED) {
                throw ValidationException::withMessages([
                    'order' => 'Only delivered orders can be returned.',
                ]);
            }

            $returnItems = [];

            foreach ($validated['items'] as $item) {

                $orderItem = OrderItem::where('id', $item['order_item_id'])
                    ->where('order_id', $orderRecord->id)
                    ->lockForUpdate()
                    ->first();

                if (!$orderItem) {
                    throw ValidationException::withMessages([
                        'items' => 'Selected product does not belong to this order.',
                    ]);
                }

                $alreadyReturned = $orderItem->returnRequestItems()
                    ->whereHas('returnRequest', function ($query) {
                        $query->whereNotIn('status', [
                            ReturnRequest::STATUS_REJECTED,
                            ReturnRequest::STATUS_CANCELLED,
                        ]);
                    })
                    ->sum('quantity');

                $availableQuantity = $orderItem->quantity - $alreadyReturned;

                if ($item['quantity'] > $availableQuantity) {
                    throw ValidationException::withMessages([
                        'items' => "Only {$availableQuantity} units are available for return of {$orderItem->product_name}.",
                    ]);
                }

                $lineTotal = $orderItem->unit_price * $item['quantity'];

                $returnItems[] = [
                    'order_item_id' => $orderItem->id,
                    'product_name' => $orderItem->product_name,
                    'quantity' => $item['quantity'],
                    'unit_price' => $orderItem->unit_price,
                    'line_total' => $lineTotal,
                ];
            }

            $newReturnRequest = ReturnRequest::create([
                'order_id' => $orderRecord->id,
                'user_id' => $request->user()->id,
                'reason' => $validated['reason'],
                'status' => ReturnRequest::STATUS_PENDING,
            ]);

            $newReturnRequest->items()->createMany($returnItems);

            return $newReturnRequest;
        });

        return response()->json([
            'success' => true,
            'message' => 'Return request submitted successfully.',
            'data' => new ReturnRequestResource(
                $returnRequest->load('items')
            ),
        ], 201);
    }

    // Display customer's return requests
    public function index(Request $request)
    {
        $returnRequests = ReturnRequest::where(
            'user_id',
            $request->user()->id
        )
            ->with(['order', 'items', 'refund'])
            ->latest()
            ->paginate(10);

        $returnRequests->getCollection()->transform(function ($returnRequest) {
            return (new ReturnRequestResource($returnRequest))->resolve();
        });

        return response()->json([
            'success' => true,
            'data' => $returnRequests,
        ]);
    }

    // Display single customer return request
    public function show(Request $request, int $id)
    {
        $returnRequest = ReturnRequest::where(
            'user_id',
            $request->user()->id
        )
            ->with(['order', 'items', 'refund'])
            ->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => new ReturnRequestResource($returnRequest),
        ]);
    }

    // Display all return requests (Admin)
    public function adminIndex()
    {
        $returnRequests = ReturnRequest::with([
            'user',
            'order',
            'items',
            'refund',
        ])
            ->latest()
            ->paginate(10);

        $returnRequests->getCollection()->transform(function ($returnRequest) {
            return (new ReturnRequestResource($returnRequest))->resolve();
        });

        return response()->json([
            'success' => true,
            'data' => $returnRequests,
        ]);
    }

    // Display particular return request (Admin)
    public function adminShow(int $id)
    {
        $returnRequest = ReturnRequest::with([
            'user',
            'order',
            'items',
            'refund',
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => new ReturnRequestResource($returnRequest),
        ]);
    }

    // Approve return request (Admin)
    public function approve(ApproveReturnRequest $request, int $id)
    {
        $validated = $request->validated();

        $returnRequest = DB::transaction(function () use ($id, $validated) {

            $returnRequest = ReturnRequest::where('id', $id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($returnRequest->status !== ReturnRequest::STATUS_PENDING) {
                throw ValidationException::withMessages([
                    'status' => 'Only pending return requests can be approved.',
                ]);
            }

            $returnRequest->update([
                'status' => ReturnRequest::STATUS_APPROVED,
                'admin_note' => $validated['admin_note'] ?? null,
                'reviewed_at' => now(),
            ]);

            return $returnRequest;
        });

        return response()->json([
            'success' => true,
            'message' => 'Return request approved successfully.',
            'data' => new ReturnRequestResource(
                $returnRequest->load(['items', 'refund'])
            ),
        ]);
    }

    // Reject return request (Admin)
    public function reject(RejectReturnRequest $request, int $id)
    {
        $validated = $request->validated();

        $returnRequest = DB::transaction(function () use ($id, $validated) {

            $returnRequest = ReturnRequest::where('id', $id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($returnRequest->status !== ReturnRequest::STATUS_PENDING) {
                throw ValidationException::withMessages([
                    'status' => 'Only pending return requests can be rejected.',
                ]);
            }

            $returnRequest->update([
                'status' => ReturnRequest::STATUS_REJECTED,
                'admin_note' => $validated['admin_note'],
                'reviewed_at' => now(),
            ]);

            return $returnRequest;
        });

        return response()->json([
            'success' => true,
            'message' => 'Return request rejected successfully.',
            'data' => new ReturnRequestResource($returnRequest),
        ]);
    }

    // Mark returned products as received (Admin)
    public function markReceived(MarkReturnReceivedRequest $request, int $id)
    {
        $validated = $request->validated();

        $returnRequest = DB::transaction(function () use ($id, $validated) {

            $returnRequest = ReturnRequest::where('id', $id)
                ->lockForUpdate()
                ->with('items')
                ->firstOrFail();

            if ($returnRequest->status !== ReturnRequest::STATUS_APPROVED) {
                throw ValidationException::withMessages([
                    'status' => 'Only approved return requests can be marked as received.',
                ]);
            }

            // Calculate refund amount from returned products
            $refundAmount = $returnRequest->items->sum('line_total');

            // Update return request status
            $returnRequest->update([
                'status' => ReturnRequest::STATUS_RECEIVED,
                'admin_note' => $validated['admin_note']
                    ?? $returnRequest->admin_note,
            ]);

            // Create pending refund record
            Refund::create([
                'return_request_id' => $returnRequest->id,
                'amount' => $refundAmount,
                'status' => Refund::STATUS_PENDING,
            ]);

            return $returnRequest;
        });

        return response()->json([
            'success' => true,
            'message' => 'Products received and refund record created successfully.',
            'data' => new ReturnRequestResource(
                $returnRequest->load(['items', 'refund'])
            ),
        ]);
    }

    // Process refund (Admin)
    public function processRefund(ProcessRefundRequest $request, int $id)
    {
        $validated = $request->validated();

        $refund = DB::transaction(function () use ($id, $validated) {

            $returnRequest = ReturnRequest::where('id', $id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($returnRequest->status !== ReturnRequest::STATUS_RECEIVED) {
                throw ValidationException::withMessages([
                    'status' => 'Products must be received before processing a refund.',
                ]);
            }

            $refund = Refund::where('return_request_id', $id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($refund->status !== Refund::STATUS_PENDING) {
                throw ValidationException::withMessages([
                    'refund' => 'This refund has already been processed or is not pending.',
                ]);
            }

            $refund->update([
                'status' => Refund::STATUS_COMPLETED,
                'refund_method' => $validated['refund_method'],
                'transaction_reference' => $validated['transaction_reference'],
                'processed_at' => now(),
            ]);

            $returnRequest->update([
                'status' => ReturnRequest::STATUS_COMPLETED,
            ]);

            return $refund;
        });

        return response()->json([
            'success' => true,
            'message' => 'Refund processed successfully.',
            'data' => new RefundResource(
                $refund->load('returnRequest')
            ),
        ]);
    }

    // Cancel customer's pending return request
    public function cancel(Request $request, int $id)
    {
        return DB::transaction(function () use ($request, $id) {

            $returnRequest = ReturnRequest::where('user_id', $request->user()->id)
                ->lockForUpdate()
                ->findOrFail($id);

            if ($returnRequest->status !== ReturnRequest::STATUS_PENDING) {
                return response()->json([
                    'message' => 'Only pending return requests can be cancelled.',
                ], 422);
            }

            $returnRequest->update([
                'status' => ReturnRequest::STATUS_CANCELLED,
            ]);

            return response()->json([
                'message' => 'Return request cancelled successfully.',
                'data' => new ReturnRequestResource($returnRequest),
            ]);
        });
    }
}
