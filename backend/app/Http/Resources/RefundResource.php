<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RefundResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'return_request_id' => $this->return_request_id,
            'amount' => $this->amount,
            'status' => $this->status,
            'refund_method' => $this->refund_method,
            'transaction_reference' => $this->transaction_reference,
            'processed_at' => $this->processed_at,
            'created_at' => $this->created_at,

            'return_request' => $this->whenLoaded(
                'returnRequest',
                function () {
                    return [
                        'id' => $this->returnRequest->id,
                        'order_id' => $this->returnRequest->order_id,
                        'status' => $this->returnRequest->status,
                    ];
                }
            ),
        ];
    }
}
