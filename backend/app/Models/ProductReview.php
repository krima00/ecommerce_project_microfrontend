<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductReview extends Model
{
    protected $fillable = [
        'user_id',
        'product_id',
        'order_id',
        'rating',
        'review',
    ];

    protected function casts(): array
    {
        return [
            'rating' => 'integer',
        ];
    }

    // Review belongs to one customer
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    // Review belongs to one product
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    // Review belongs to one order
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
