<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'address_id' => $this->address_id,
            'order_number' => $this->order_number,
            'status' => $this->status,

            'subtotal' => $this->subtotal,
            'shipping_amount' => $this->shipping_amount,
            'total_amount' => $this->total_amount,

            // Delivery address snapshot
            'delivery_name' => $this->delivery_name,
            'delivery_phone' => $this->delivery_phone,
            'delivery_address_line1' => $this->delivery_address_line1,
            'delivery_address_line2' => $this->delivery_address_line2,
            'delivery_city' => $this->delivery_city,
            'delivery_state' => $this->delivery_state,
            'delivery_postal_code' => $this->delivery_postal_code,
            'delivery_country' => $this->delivery_country,

            // Related data
            'items' => OrderItemResource::collection(
                $this->whenLoaded('items')
            ),

            'payment' => new PaymentResource(
                $this->whenLoaded('payment')
            ),

            'address' => new AddressResource(
                $this->whenLoaded('address')
            ),

            // Return only selected customer fields
            'user' => $this->whenLoaded('user', function () {
                return [
                    'id' => $this->user->id,
                    'name' => $this->user->name,
                    'email' => $this->user->email,
                ];
            }),

            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}