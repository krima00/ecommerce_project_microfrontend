<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CartApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_add_product_to_cart(): void
    {
        $user = User::factory()->create();

        $product = Product::factory()->create([
            'stock' => 10,
            'is_active' => true,
        ]);

        $response = $this->actingAs($user)->postJson('/api/cart/items', [
            'product_id' => $product->id,
            'quantity' => 2,
        ]);

        $response->assertStatus(201);

        $response->assertJson([
            'success' => true,
            'message' => 'Product added to cart successfully.',
        ]);

        $response->assertJsonPath('data.quantity', 2);
    }

    public function test_user_can_add_same_product_again(): void
    {
        $user = User::factory()->create();

        $product = Product::factory()->create([
            'stock' => 10,
            'is_active' => true,
        ]);

        $this->actingAs($user)->postJson('/api/cart/items', [
            'product_id' => $product->id,
            'quantity' => 2,
        ]);

        $response = $this->actingAs($user)->postJson('/api/cart/items', [
            'product_id' => $product->id,
            'quantity' => 3,
        ]);

        $response->assertStatus(201);

        $response->assertJsonPath('data.quantity', 5);
    }

    public function test_user_cannot_add_inactive_product(): void
    {
        $user = User::factory()->create();

        $product = Product::factory()->create([
            'stock' => 10,
            'is_active' => false,
        ]);

        $response = $this->actingAs($user)->postJson('/api/cart/items', [
            'product_id' => $product->id,
            'quantity' => 1,
        ]);

        $response->assertStatus(422);

        $response->assertJsonValidationErrors('product_id');
    }

    public function test_user_cannot_add_more_than_available_stock(): void
    {
        $user = User::factory()->create();

        $product = Product::factory()->create([
            'stock' => 5,
            'is_active' => true,
        ]);

        $response = $this->actingAs($user)->postJson('/api/cart/items', [
            'product_id' => $product->id,
            'quantity' => 10,
        ]);

        $response->assertStatus(422);

        $response->assertJsonValidationErrors('quantity');
    }

    public function test_guest_cannot_add_product_to_cart(): void
    {
        $product = Product::factory()->create();

        $response = $this->postJson('/api/cart/items', [
            'product_id' => $product->id,
            'quantity' => 1,
        ]);

        $response->assertUnauthorized();
    }

    public function test_user_can_view_empty_cart(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->getJson('/api/cart');

        $response->assertStatus(200);

        $response->assertJsonPath('message', 'Cart is empty.');

        $response->assertJsonPath('data.items', []);

        $response->assertJsonPath('data.total', '0.00');
    }


    public function test_user_can_update_cart_item_quantity(): void
    {
        $user = User::factory()->create();

        $product = Product::factory()->create([
            'stock' => 10,
            'is_active' => true,
        ]);

        $this->actingAs($user)->postJson('/api/cart/items', [
            'product_id' => $product->id,
            'quantity' => 2,
        ]);

        $cartItem = $user->cart()->first()->items()->first();

        $response = $this->actingAs($user)->putJson(
            '/api/cart/items/' . $cartItem->id,
            ['quantity' => 5]
        );

        $response->assertStatus(200);
        $response->assertJsonPath('data.quantity', 5);
    }

    public function test_user_cannot_update_quantity_more_than_stock(): void
    {
        $user = User::factory()->create();

        $product = Product::factory()->create([
            'stock' => 5,
            'is_active' => true,
        ]);

        $this->actingAs($user)->postJson('/api/cart/items', [
            'product_id' => $product->id,
            'quantity' => 2,
        ]);

        $cartItem = $user->cart()->first()->items()->first();

        $response = $this->actingAs($user)->putJson(
            '/api/cart/items/' . $cartItem->id,
            ['quantity' => 10]
        );

        $response->assertStatus(422);
        $response->assertJsonValidationErrors('quantity');
    }

    public function test_user_can_remove_product_from_cart(): void
    {
        $user = User::factory()->create();

        $product = Product::factory()->create([
            'stock' => 10,
            'is_active' => true,
        ]);

        $this->actingAs($user)->postJson('/api/cart/items', [
            'product_id' => $product->id,
            'quantity' => 2,
        ]);

        $cartItem = $user->cart()->first()->items()->first();

        $response = $this->actingAs($user)->deleteJson(
            '/api/cart/items/' . $cartItem->id
        );

        $response->assertStatus(200);

        $response->assertJson([
            'success' => true,
            'message' => 'Product removed from cart successfully.',
        ]);

        $this->assertDatabaseMissing('cart_items', [
            'id' => $cartItem->id,
        ]);
    }

    public function test_guest_cannot_view_cart(): void
    {
        $response = $this->getJson('/api/cart');

        $response->assertUnauthorized();
    }

}
