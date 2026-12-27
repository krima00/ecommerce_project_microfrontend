<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CartController extends Controller
{
    // Add a product to the user's cart
    public function store(Request $request)
    {
        $validated = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'quantity' => ['required', 'integer', 'min:1'],
        ]);

        $user = $request->user();

        $cartItem = DB::transaction(function () use ($user, $validated) {

            // Lock user to prevent duplicate cart creation
            $user = $user->newQuery()
                ->whereKey($user->id)
                ->lockForUpdate()
                ->firstOrFail();

            // Create cart if it does not exist
            $cart = $user->cart()->firstOrCreate([]);

            // Lock cart
            $cart = $cart->newQuery()
                ->whereKey($cart->id)
                ->lockForUpdate()
                ->firstOrFail();

            // Lock product
            $product = Product::whereKey($validated['product_id'])
                ->lockForUpdate()
                ->firstOrFail();

            if (!$product->is_active) {
                throw ValidationException::withMessages([
                    'product_id' => ['This product is not available.'],
                ]);
            }

            // Find and lock existing cart item
            $cartItem = $cart->items()
                ->where('product_id', $product->id)
                ->lockForUpdate()
                ->first();

            $currentQuantity = $cartItem?->quantity ?? 0;

            $newQuantity = $currentQuantity + $validated['quantity'];

            // Check available stock
            if ($newQuantity > $product->stock) {
                throw ValidationException::withMessages([
                    'quantity' => ['Not enough stock available.'],
                ]);
            }

            // Update existing item or create new item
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

        return response()->json([
            'success' => true,
            'message' => 'Product added to cart successfully.',
            'data' => $cartItem->load('product'),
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
        // convert rs to paisa
        $totalPaise = 0;

        foreach ($cart->items as $item) {
            $unitPricePaise = (int) round(
                (float) $item->product->price * 100
            );

            $totalPaise += $unitPricePaise * $item->quantity;
        }
        
        //at end of total convert paisa to rs
        return response()->json([
            'success' => true,
            'message' => 'Cart retrieved successfully.',
            'data' => [
                'items' => $cart->items,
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
    public function update(Request $request, int $itemId)
    {
        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1'],
        ]);

        $user = $request->user();

        $cartItem = DB::transaction(function () use ($user, $itemId, $validated) {

            // Lock customer's cart
            $cart = $user->cart()
                ->lockForUpdate()
                ->firstOrFail();

            // Find and lock cart item
            $cartItem = $cart->items()
                ->whereKey($itemId)
                ->lockForUpdate()
                ->firstOrFail();

            // Lock product
            $product = Product::whereKey($cartItem->product_id)
                ->lockForUpdate()
                ->firstOrFail();

            if (!$product->is_active) {
                throw ValidationException::withMessages([
                    'product' => ['This product is not available.'],
                ]);
            }

            // Check available stock
            if ($validated['quantity'] > $product->stock) {
                throw ValidationException::withMessages([
                    'quantity' => ['Not enough stock available.'],
                ]);
            }

            // Update quantity
            $cartItem->update([
                'quantity' => $validated['quantity'],
            ]);

            return $cartItem;

        }, 3);

        return response()->json([
            'success' => true,
            'message' => 'Cart quantity updated successfully.',
            'data' => $cartItem->load('product'),
        ]);
    }

    // Remove product from cart
    public function destroy(Request $request, int $itemId)
    {
        DB::transaction(function () use ($request, $itemId) {

            // Lock customer's cart
            $cart = $request->user()
                ->cart()
                ->lockForUpdate()
                ->firstOrFail();

            // Find and lock cart item
            $cartItem = $cart->items()
                ->whereKey($itemId)
                ->lockForUpdate()
                ->firstOrFail();

            // Delete cart item
            $cartItem->delete();

        }, 3);

        return response()->json([
            'success' => true,
            'message' => 'Product removed from cart successfully.',
        ]);
    }
}