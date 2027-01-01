<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProductIndexRequest;
use App\Http\Requests\StoreProductRequest;
use App\Http\Requests\UpdateProductRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;

class ProductController extends Controller
{
    // Display products with filters
    public function index(ProductIndexRequest $request)
    {
        $validated = $request->validated();

        $perPage = $validated['per_page'] ?? 12;

        $products = Product::with('category')
            ->withAvg('reviews', 'rating')
            ->withCount('reviews')
            ->where('is_active', true)

            ->when(
                $validated['category'] ?? null,
                function ($query, $category) {
                    $query->whereHas('category', function ($q) use ($category) {
                        $q->where('slug', $category);
                    });
                }
            )

            ->when(
                $validated['search'] ?? null,
                function ($query, $search) {
                    $query->where('name', 'like', "%{$search}%");
                }
            )

            ->when(
                $validated['min_price'] ?? null,
                function ($query, $minPrice) {
                    $query->where('price', '>=', $minPrice);
                }
            )

            ->when(
                $validated['max_price'] ?? null,
                function ($query, $maxPrice) {
                    $query->where('price', '<=', $maxPrice);
                }
            )

            ->latest()
            ->paginate($perPage);

        // Format rating fields
        $products->getCollection()->transform(function ($product) {
            $product->average_rating = round(
                $product->reviews_avg_rating ?? 0,
                1
            );

            $product->reviews_count = $product->reviews_count ?? 0;

            unset($product->reviews_avg_rating);

            return $product;
        });

        return response()->json([
            'success' => true,
            'message' => 'Products retrieved successfully.',
            'data' => ProductResource::collection($products->getCollection()),
            'pagination' => [
                'current_page' => $products->currentPage(),
                'last_page' => $products->lastPage(),
                'per_page' => $products->perPage(),
                'total' => $products->total(),
            ],
        ]);
    }

    // Admin: Display all products
    public function adminIndex()
    {
        $products = Product::with('category')
            ->latest()
            ->paginate(10);

        $products->getCollection()->transform(function ($product) {
            return (new ProductResource($product))->resolve();
        });

        return response()->json([
            'success' => true,
            'message' => 'Products retrieved successfully.',
            'data' => $products,
        ]);
    }

    // Admin: Create product
    public function store(StoreProductRequest $request)
    {
        $validated = $request->validated();

        $product = Product::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Product created successfully.',
            'data' => new ProductResource($product->load('category')),
        ], 201);
    }

    // Admin: Update product
    public function update(UpdateProductRequest $request, $id)
    {
        $product = Product::findOrFail($id);

        $validated = $request->validated();

        $product->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Product updated successfully.',
            'data' => new ProductResource($product->load('category')),
        ]);
    }

    // Admin: Activate or deactivate product
    public function toggleStatus($id)
    {
        $product = Product::findOrFail($id);

        $product->update([
            'is_active' => !$product->is_active,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Product status updated successfully.',
            'data' => new ProductResource($product),
        ]);
    }

    // Admin: Delete product
    public function destroy($id)
    {
        $product = Product::findOrFail($id);

        $product->delete();

        return response()->json([
            'success' => true,
            'message' => 'Product deleted successfully.',
        ]);
    }

    // Display single product
    public function show($id)
    {
        $product = Product::with('category')
            ->withAvg('reviews', 'rating')
            ->withCount('reviews')
            ->where('is_active', true)
            ->findOrFail($id);

        $product->average_rating = round(
            $product->reviews_avg_rating ?? 0,
            1
        );

        $product->reviews_count = $product->reviews_count ?? 0;

        unset($product->reviews_avg_rating);

        return response()->json([
            'success' => true,
            'message' => 'Product retrieved successfully.',
            'data' => new ProductResource($product),
        ]);
    }
}
