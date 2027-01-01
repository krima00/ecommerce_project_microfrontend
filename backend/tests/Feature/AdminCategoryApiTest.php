<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminCategoryApiTest extends TestCase
{
    use RefreshDatabase;

    private function createAdmin(): User
    {
        $admin = User::factory()->create();

        $admin->forceFill([
            'is_admin' => true,
        ])->save();

        return $admin;
    }

    // 1. Admin can view all categories
    public function test_admin_can_view_all_categories(): void
    {
        $admin = $this->createAdmin();

        Category::factory()->count(3)->create();

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/categories');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonCount(3, 'data.data');
    }

    // 2. Admin can create category
    public function test_admin_can_create_category(): void
    {
        $admin = $this->createAdmin();

        $response = $this->actingAs($admin)
            ->postJson('/api/admin/categories', [
                'name' => 'Electronics',
                'slug' => 'electronics',
                'description' => 'Electronic products',
            ]);

        $response->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'Electronics');

        $this->assertDatabaseHas('categories', [
            'name' => 'Electronics',
            'slug' => 'electronics',
        ]);
    }

    // 3. Admin cannot create category with invalid data
    public function test_admin_cannot_create_category_with_invalid_data(): void
    {
        $admin = $this->createAdmin();

        $response = $this->actingAs($admin)
            ->postJson('/api/admin/categories', [
                'name' => '',
                'slug' => '',
            ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors([
                'name',
                'slug',
            ]);
    }

    // 4. Admin can update category
    public function test_admin_can_update_category(): void
    {
        $admin = $this->createAdmin();

        $category = Category::factory()->create();

        $response = $this->actingAs($admin)
            ->putJson("/api/admin/categories/{$category->id}", [
                'name' => 'Updated Electronics',
                'slug' => 'updated-electronics',
                'description' => 'Updated description',
            ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'Updated Electronics');

        $this->assertDatabaseHas('categories', [
            'id' => $category->id,
            'name' => 'Updated Electronics',
            'slug' => 'updated-electronics',
        ]);
    }

    // 5. Admin can update category without changing its slug
    public function test_admin_can_keep_same_slug_when_updating_category(): void
    {
        $admin = $this->createAdmin();

        $category = Category::factory()->create([
            'slug' => 'electronics',
        ]);

        $response = $this->actingAs($admin)
            ->putJson("/api/admin/categories/{$category->id}", [
                'name' => 'Updated Electronics',
                'slug' => 'electronics',
                'description' => 'Updated description',
            ]);

        $response->assertOk()
            ->assertJsonPath('data.slug', 'electronics');
    }

    // 6. Admin can delete category without products
    public function test_admin_can_delete_category_without_products(): void
    {
        $admin = $this->createAdmin();

        $category = Category::factory()->create();

        $response = $this->actingAs($admin)
            ->deleteJson("/api/admin/categories/{$category->id}");

        $response->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('categories', [
            'id' => $category->id,
        ]);
    }

    // 7. Admin cannot delete category that has products
    public function test_admin_cannot_delete_category_with_products(): void
    {
        $admin = $this->createAdmin();

        $category = Category::factory()->create();

        Product::factory()->create([
            'category_id' => $category->id,
        ]);

        $response = $this->actingAs($admin)
            ->deleteJson("/api/admin/categories/{$category->id}");

        $response->assertUnprocessable()
            ->assertJsonPath('success', false)
            ->assertJsonPath(
                'message',
                'This category cannot be deleted because it has products.'
            );

        $this->assertDatabaseHas('categories', [
            'id' => $category->id,
        ]);
    }

    // 8. Normal user cannot access admin categories
    public function test_normal_user_cannot_access_admin_categories(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)
            ->getJson('/api/admin/categories');

        $response->assertForbidden();
    }
}
