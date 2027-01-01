<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'category_id' => $this->category_id,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'price' => $this->price,
            'image_url' => $this->image_url,
            'stock' => $this->stock,
            'is_active' => $this->is_active,

            'average_rating' => $this->when(
                isset($this->average_rating),
                $this->average_rating
            ),

            'reviews_count' => $this->when(
                isset($this->reviews_count),
                $this->reviews_count
            ),

            'category' => $this->whenLoaded('category'),

            'created_at' => $this->created_at,
        ];
    }
}
