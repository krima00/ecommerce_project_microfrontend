<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Product;
use App\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminProductApiTest extends TestCase
{
    use RefreshDatabase;

    // Create admin user
    private function createAdmin(): User
    {
        $admin = User::factory()->create();

        $admin->forceFill([
            'is_admin' => true,
        ])->save();

        return $admin;
    }

    // Create category
    private function createCategory(): Category
    {
        return Category::factory()->create();
    }

    // Admin can view all products
    public function test_admin_can_view_all_products(): void
    {
        $admin = $this->createAdmin();

        Product::factory()->create();

        $this->actingAs($admin)
            ->getJson('/api/admin/products')
            ->assertOk()
            ->assertJsonPath('success', true);
    }

    // Admin can create product
    public function test_admin_can_create_product(): void
    {
        $admin = $this->createAdmin();
        $category = $this->createCategory();

        $this->actingAs($admin)
            ->postJson('/api/admin/products', [
                'category_id' => $category->id,
                'name' => 'Running Shoes',
                'slug' => 'running-shoes',
                'description' => 'Comfortable running shoes.',
                'price' => 1200,
                'image_url' => 'https://example.com/shoes.jpg',
                'stock' => 20,
                'is_active' => true,
            ])
            ->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'Running Shoes');

        $this->assertDatabaseHas('products', [
            'slug' => 'running-shoes',
            'price' => 1200,
            'stock' => 20,
        ]);
    }

    // Product validation works
    public function test_admin_cannot_create_product_with_invalid_data(): void
    {
        $admin = $this->createAdmin();

        $this->actingAs($admin)
            ->postJson('/api/admin/products', [
                'category_id' => 9999,
                'name' => '',
                'slug' => '',
                'price' => -100,
                'stock' => -5,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'category_id',
                'name',
                'slug',
                'price',
                'stock',
            ]);
    }

    // Admin can update product
    public function test_admin_can_update_product(): void
    {
        $admin = $this->createAdmin();
        $category = $this->createCategory();

        $product = Product::factory()->create();

        $this->actingAs($admin)
            ->putJson("/api/admin/products/{$product->id}", [
                'category_id' => $category->id,
                'name' => 'Updated Shoes',
                'slug' => 'updated-shoes',
                'description' => 'Updated description.',
                'price' => 1500,
                'image_url' => 'https://example.com/updated.jpg',
                'stock' => 30,
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Updated Shoes');

        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'name' => 'Updated Shoes',
            'price' => 1500,
            'stock' => 30,
        ]);
    }

    // Admin can activate or deactivate product
    public function test_admin_can_toggle_product_status(): void
    {
        $admin = $this->createAdmin();

        $product = Product::factory()->create([
            'is_active' => true,
        ]);

        $this->actingAs($admin)
            ->patchJson("/api/admin/products/{$product->id}/status")
            ->assertOk()
            ->assertJsonPath('data.is_active', false);

        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'is_active' => false,
        ]);
    }

    // Admin can delete product
    public function test_admin_can_delete_product(): void
    {
        $admin = $this->createAdmin();

        $product = Product::factory()->create();

        $response = $this->actingAs($admin)
            ->deleteJson("/api/admin/products/{$product->id}");

        $response->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('products', [
            'id' => $product->id,
        ]);
    }

    // Normal user cannot access admin products
    public function test_normal_user_cannot_access_admin_products(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->getJson('/api/admin/products')
            ->assertForbidden();
    }

    // Guest cannot access admin products
    public function test_guest_cannot_access_admin_products(): void
    {
        $this->getJson('/api/admin/products')
            ->assertUnauthorized();
    }
}
