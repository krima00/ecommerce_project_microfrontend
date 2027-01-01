<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Order extends Model
{
    public const STATUS_PENDING = 'pending';
    public const STATUS_CONFIRMED = 'confirmed';
    public const STATUS_PROCESSING = 'processing';
    public const STATUS_SHIPPED = 'shipped';
    public const STATUS_DELIVERED = 'delivered';
    public const STATUS_CANCELLED = 'cancelled';

    protected $fillable = [
        'user_id',
        'address_id',
        'order_number',
        'status',
        'subtotal',
        'shipping_amount',
        'total_amount',
        'delivery_name',
        'delivery_phone',
        'delivery_address_line1',
        'delivery_address_line2',
        'delivery_city',
        'delivery_state',
        'delivery_postal_code',
        'delivery_country',
    ];

    protected function casts(): array
    {
        return [
            'subtotal' => 'decimal:2',
            'shipping_amount' => 'decimal:2',
            'total_amount' => 'decimal:2',
        ];
    }

    // An order belongs to one customer
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    // An order belongs to one delivery address
    public function address(): BelongsTo
    {
        return $this->belongsTo(Address::class);
    }

    // An order contains multiple products
    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    // An order has one payment
    public function payment(): HasOne
    {
        return $this->hasOne(Payment::class);
    }

    // An order can have multiple product reviews
    public function reviews(): HasMany
    {
        return $this->hasMany(ProductReview::class);
    }

    // An order can have multiple return requests
    public function returnRequests(): HasMany
    {
        return $this->hasMany(ReturnRequest::class);
    }
}