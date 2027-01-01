<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProductReviewRequest;
use App\Http\Requests\UpdateProductReviewRequest;
use App\Http\Resources\ProductReviewResource;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductReview;
use Illuminate\Http\Request;

class ProductReviewController extends Controller
{
    // Customer: Submit a review
    public function store(StoreProductReviewRequest $request)
    {
        $validated = $request->validated();

        $order = Order::where('id', $validated['order_id'])
            ->where('user_id', $request->user()->id)
            ->where('status', 'delivered')
            ->whereHas('items', function ($query) use ($validated) {
                $query->where('product_id', $validated['product_id']);
            })
            ->first();

        if (!$order) {
            return response()->json([
                'success' => false,
                'message' => 'You can review only products from your delivered orders.',
            ], 403);
        }

        $existingReview = ProductReview::where('user_id', $request->user()->id)
            ->where('product_id', $validated['product_id'])
            ->where('order_id', $validated['order_id'])
            ->exists();

        if ($existingReview) {
            return response()->json([
                'success' => false,
                'message' => 'You have already reviewed this product for this order.',
            ], 409);
        }

        $review = ProductReview::create([
            'user_id' => $request->user()->id,
            'product_id' => $validated['product_id'],
            'order_id' => $validated['order_id'],
            'rating' => $validated['rating'],
            'review' => $validated['review'] ?? null,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Product review submitted successfully.',
            'data' => new ProductReviewResource($review->load('user')),
        ], 201);
    }

    // Display product reviews
    public function index($productId)
    {
        $product = Product::findOrFail($productId);

        $reviews = $product->reviews()
            ->with('user:id,name')
            ->latest()
            ->paginate(10);

        $reviews->getCollection()->transform(function ($review) {
            return (new ProductReviewResource($review))->resolve();
        });

        return response()->json([
            'success' => true,
            'average_rating' => round(
                $product->reviews()->avg('rating') ?? 0,
                1
            ),
            'total_reviews' => $product->reviews()->count(),
            'data' => $reviews,
        ]);
    }

    // Customer: Edit own review
    public function update(UpdateProductReviewRequest $request, $id)
    {
        $review = ProductReview::where('id', $id)
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        $validated = $request->validated();

        $review->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Product review updated successfully.',
            'data' => new ProductReviewResource($review->load('user')),
        ]);
    }

    // Customer: Display reviews for an order
    public function orderReviews(Request $request, $orderId)
    {
        $order = Order::where('id', $orderId)
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        $reviews = ProductReview::where('order_id', $order->id)
            ->where('user_id', $request->user()->id)
            ->get();

        return response()->json([
            'success' => true,
            'data' => ProductReviewResource::collection($reviews),
        ]);
    }
}
