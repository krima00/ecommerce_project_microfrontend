<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\HasMany;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    // Fields that can be assigned through mass assignment
    protected $fillable = [
        'name',
        'email',
        'password',
    ];

    // Hide sensitive fields from API responses
    protected $hidden = [
        'password',
        'remember_token',
    ];

    // Convert database values into appropriate PHP types
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_admin' => 'boolean',
        ];
    }

    // One user has one cart
    public function cart(): HasOne
    {
        return $this->hasOne(Cart::class);
    }

    // One user can have multiple addresses
    public function addresses(): HasMany
    {
        return $this->hasMany(Address::class);
    }

    // One user can have multiple orders
    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    // A customer can have multiple return requests
    public function returnRequests(): HasMany
    {
        return $this->hasMany(ReturnRequest::class);
    }
}