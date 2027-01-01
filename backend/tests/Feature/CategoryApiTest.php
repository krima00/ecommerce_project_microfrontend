<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CategoryApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_categories_api_returns_successfully(): void
    {
        $response = $this->getJson('/api/categories');

        $response->assertStatus(200);

        $response->assertJsonStructure([
            'success',
            'message',
            'data',
        ]);
    }


    public function test_categories_api_returns_created_category(): void
    {
        $category = Category::factory()->create([
            'name' => 'Shoes',
            'slug' => 'shoes',
        ]);

        Product::factory()->create([
            'category_id' => $category->id,
            'name' => 'Running Shoes',
            'is_active' => true,
        ]);

        $response = $this->getJson('/api/categories');

        $response->assertStatus(200);

        $response->assertJsonFragment([
            'name' => 'Shoes',
            'slug' => 'shoes',
        ]);
    }


    public function test_categories_api_returns_products_count(): void
    {
        $category = Category::factory()->create();

        Product::factory()->count(3)->create([
            'category_id' => $category->id,
        ]);

        $response = $this->getJson('/api/categories');

        $response->assertStatus(200);

        $response->assertJsonFragment([
            'products_count' => 3,
        ]);
    }
}
