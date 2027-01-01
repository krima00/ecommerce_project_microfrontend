<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_products_api_returns_successfully(): void
    {
        $response = $this->getJson('/api/products');

        $response->assertStatus(200);

        $response->assertJsonStructure([
            'success',
            'message',
            'data' => [
                '*' => [
                    'id',
                    'name',
                    'slug',
                    'description',
                    'price',
                    'image_url',
                    'stock',
                    'is_active',
                    'category',
                ],
            ],
        ]);

        $response->assertJson([
            'success' => true,
            'message' => 'Products retrieved successfully.',
        ]);
    }

    public function test_products_api_returns_created_product(): void
    {
        $product = Product::factory()->create([
            'name' => 'Test Shoes',
            'price' => 200,
            'stock' => 10,
            'is_active' => true,
        ]);

        $response = $this->getJson('/api/products');

        $response->assertStatus(200);

        $response->assertJsonFragment([
            'name' => 'Test Shoes',
            'price' => '200.00',
            'stock' => 10,
        ]);
    }


public function test_products_api_does_not_return_inactive_products(): void
{
    Product::factory()->create([
        'name' => 'Active Shoes',
        'is_active' => true,
    ]);

    Product::factory()->create([
        'name' => 'Inactive Shoes',
        'is_active' => false,
    ]);

    $response = $this->getJson('/api/products');

    $response->assertStatus(200);

    $response->assertJsonFragment([
        'name' => 'Active Shoes',
    ]);

    $response->assertJsonMissing([
        'name' => 'Inactive Shoes',
    ]);
}
public function test_products_api_filters_products_by_category(): void
{
    $shoes = Category::factory()->create([
        'name' => 'Shoes',
        'slug' => 'shoes',
    ]);

    $clothes = Category::factory()->create([
        'name' => 'Clothes',
        'slug' => 'clothes',
    ]);

    Product::factory()->create([
        'category_id' => $shoes->id,
        'name' => 'Running Shoes',
        'is_active' => true,
    ]);

    Product::factory()->create([
        'category_id' => $clothes->id,
        'name' => 'T-Shirt',
        'is_active' => true,
    ]);

    $response = $this->getJson('/api/products?category=shoes');

    $response->assertStatus(200);

    $response->assertJsonFragment([
        'name' => 'Running Shoes',
    ]);

    $response->assertJsonMissing([
        'name' => 'T-Shirt',
    ]);
}

}
