<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class ReturnRequest extends Model
{
    // Return request statuses
    public const STATUS_PENDING = 'pending';
    public const STATUS_APPROVED = 'approved';
    public const STATUS_REJECTED = 'rejected';
    public const STATUS_RECEIVED = 'received';
    public const STATUS_COMPLETED = 'completed';
    public const STATUS_CANCELLED = 'cancelled';

    protected $fillable = [
        'order_id',
        'user_id',
        'reason',
        'status',
        'admin_note',
        'reviewed_at',
    ];

    protected function casts(): array
    {
        return [
            'reviewed_at' => 'datetime',
        ];
    }

    // Return request belongs to one order
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    // Return request belongs to one customer
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    // Return request contains multiple products
    public function items(): HasMany
    {
        return $this->hasMany(ReturnRequestItem::class);
    }

    // Return request has one refund
    public function refund(): HasOne
    {
        return $this->hasOne(Refund::class);
    }
}
