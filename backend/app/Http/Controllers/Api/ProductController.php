<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    // Customer: Get active products with search and filters
    public function index(Request $request)
    {
        $validated = $request->validate([
            'category' => [
                'sometimes',
                'required',
                'string',
                'exists:categories,slug',
            ],
            'search' => [
                'sometimes',
                'nullable',
                'string',
                'max:255',
            ],
            'min_price' => [
                'sometimes',
                'nullable',
                'numeric',
                'min:0',
            ],
            'max_price' => [
                'sometimes',
                'nullable',
                'numeric',
                'min:0',
                'gte:min_price',
            ],
            'per_page' => [
                'sometimes',
                'integer',
                'min:1',
                'max:50',
            ],
        ]);

        $perPage = $validated['per_page'] ?? 12;

        $products = Product::with('category')
            ->where('is_active', true)

            // Filter by category
            ->when(
                $validated['category'] ?? null,
                function ($query, $category) {
                    $query->whereHas('category', function ($q) use ($category) {
                        $q->where('slug', $category);
                    });
                }
            )

            // Search by product name
            ->when(
                $validated['search'] ?? null,
                function ($query, $search) {
                    $query->where('name', 'like', "%{$search}%");
                }
            )

            // Minimum price filter
            ->when(
                $validated['min_price'] ?? null,
                function ($query, $minPrice) {
                    $query->where('price', '>=', $minPrice);
                }
            )

            // Maximum price filter
            ->when(
                $validated['max_price'] ?? null,
                function ($query, $maxPrice) {
                    $query->where('price', '<=', $maxPrice);
                }
            )

            ->latest()
            ->paginate($perPage);

        return response()->json([
            'success' => true,
            'message' => 'Products retrieved successfully.',
            'data' => $products->items(),
            'pagination' => [
                'current_page' => $products->currentPage(),
                'last_page' => $products->lastPage(),
                'per_page' => $products->perPage(),
                'total' => $products->total(),
            ],
        ]);
    }

    // Admin: Get all products
    public function adminIndex(Request $request)
    {
        $products = Product::with('category')
            ->latest()
            ->paginate(10);

        return response()->json([
            'success' => true,
            'message' => 'Products retrieved successfully.',
            'data' => $products,
        ]);
    }

    // Admin: Create product
    public function store(Request $request)
    {
        $validated = $request->validate([
            'category_id' => ['required', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['required', 'string', 'max:255', 'unique:products,slug'],
            'description' => ['nullable', 'string'],
            'price' => ['required', 'numeric', 'min:0'],
            'image_url' => ['nullable', 'url', 'max:2048'],
            'stock' => ['required', 'integer', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $product = Product::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Product created successfully.',
            'data' => $product->load('category'),
        ], 201);
    }

    // Admin: Update product
    public function update(Request $request, $id)
    {
        $product = Product::findOrFail($id);

        $validated = $request->validate([
            'category_id' => ['required', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:255'],
            'slug' => [
                'required',
                'string',
                'max:255',
                Rule::unique('products', 'slug')->ignore($product->id),
            ],
            'description' => ['nullable', 'string'],
            'price' => ['required', 'numeric', 'min:0'],
            'image_url' => ['nullable', 'url', 'max:2048'],
            'stock' => ['required', 'integer', 'min:0'],
        ]);

        $product->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Product updated successfully.',
            'data' => $product->load('category'),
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
            'data' => $product,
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
}