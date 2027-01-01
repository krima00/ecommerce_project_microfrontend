<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreCartRequest;
use App\Http\Requests\UpdateCartRequest;
use App\Http\Resources\CartItemResource;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CartController extends Controller
{
    // Add a product to the user's cart
    public function store(StoreCartRequest $request)
    {
        $validated = $request->validated();

        $user = $request->user();

        $cartItem = DB::transaction(function () use ($user, $validated) {

            $user = $user->newQuery()
                ->whereKey($user->id)
                ->lockForUpdate()
                ->firstOrFail();

            $cart = $user->cart()->firstOrCreate([]);

            $cart = $cart->newQuery()
                ->whereKey($cart->id)
                ->lockForUpdate()
                ->firstOrFail();

            $product = Product::whereKey($validated['product_id'])
                ->lockForUpdate()
                ->firstOrFail();

            if (!$product->is_active) {
                throw ValidationException::withMessages([
                    'product_id' => ['This product is not available.'],
                ]);
            }

            $cartItem = $cart->items()
                ->where('product_id', $product->id)
                ->lockForUpdate()
                ->first();

            $currentQuantity = $cartItem?->quantity ?? 0;

            $newQuantity = $currentQuantity + $validated['quantity'];

            if ($newQuantity > $product->stock) {
                throw ValidationException::withMessages([
                    'quantity' => ['Not enough stock available.'],
                ]);
            }

            if ($cartItem) {
                $cartItem->update([
                    'quantity' => $newQuantity,
                ]);
            } else {
                $cartItem = $cart->items()->create([
                    'product_id' => $product->id,
                    'quantity' => $newQuantity,
                ]);
            }

            return $cartItem;

        }, 3);

        $cartItem->load('product');

        return response()->json([
            'success' => true,
            'message' => 'Product added to cart successfully.',
            'data' => new CartItemResource($cartItem),
        ], 201);
    }

    // Display the user's cart
    public function index(Request $request)
    {
        $cart = $request->user()
            ->cart()
            ->with('items.product.category')
            ->first();

        if (!$cart) {
            return response()->json([
                'success' => true,
                'message' => 'Cart is empty.',
                'data' => [
                    'items' => [],
                    'total' => '0.00',
                ],
            ]);
        }

        // Calculate total using paise
        $totalPaise = 0;

        foreach ($cart->items as $item) {
            $unitPricePaise = (int) round(
                (float) $item->product->price * 100
            );

            $totalPaise += $unitPricePaise * $item->quantity;
        }

        return response()->json([
            'success' => true,
            'message' => 'Cart retrieved successfully.',
            'data' => [
                'items' => CartItemResource::collection($cart->items),
                'total' => number_format(
                    $totalPaise / 100,
                    2,
                    '.',
                    ''
                ),
            ],
        ]);
    }

    // Update product quantity
    public function update(UpdateCartRequest $request, int $itemId)
    {
        $validated = $request->validated();

        $user = $request->user();

        $cartItem = DB::transaction(function () use ($user, $itemId, $validated) {

            $cart = $user->cart()
                ->lockForUpdate()
                ->firstOrFail();

            $cartItem = $cart->items()
                ->whereKey($itemId)
                ->lockForUpdate()
                ->firstOrFail();

            $product = Product::whereKey($cartItem->product_id)
                ->lockForUpdate()
                ->firstOrFail();

            if (!$product->is_active) {
                throw ValidationException::withMessages([
                    'product' => ['This product is not available.'],
                ]);
            }

            if ($validated['quantity'] > $product->stock) {
                throw ValidationException::withMessages([
                    'quantity' => ['Not enough stock available.'],
                ]);
            }

            $cartItem->update([
                'quantity' => $validated['quantity'],
            ]);

            return $cartItem;

        }, 3);

        $cartItem->load('product');

        return response()->json([
            'success' => true,
            'message' => 'Cart quantity updated successfully.',
            'data' => new CartItemResource($cartItem),
        ]);
    }

    // Remove product from cart
    public function destroy(Request $request, int $itemId)
    {
        DB::transaction(function () use ($request, $itemId) {

            $cart = $request->user()
                ->cart()
                ->lockForUpdate()
                ->firstOrFail();

            $cartItem = $cart->items()
                ->whereKey($itemId)
                ->lockForUpdate()
                ->firstOrFail();

            $cartItem->delete();

        }, 3);

        return response()->json([
            'success' => true,
            'message' => 'Product removed from cart successfully.',
        ]);
    }
}