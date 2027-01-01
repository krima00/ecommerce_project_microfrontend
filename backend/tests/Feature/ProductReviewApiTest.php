<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Product;
use App\Models\Address;
use App\Models\Order;
use App\Models\ProductReview;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductReviewApiTest extends TestCase
{
    use RefreshDatabase;

    private function createDeliveredOrder(User $user): array
    {
        $address = Address::factory()->create([
            'user_id' => $user->id,
        ]);

        $product = Product::factory()->create([
            'price' => 200,
            'stock' => 10,
            'is_active' => true,
        ]);

        $this->actingAs($user)->postJson('/api/cart/items', [
            'product_id' => $product->id,
            'quantity' => 1,
        ])->assertStatus(201);

        $this->actingAs($user)->postJson('/api/orders', [
            'address_id' => $address->id,
        ])->assertStatus(201);

        $order = Order::where('user_id', $user->id)
            ->latest('id')
            ->firstOrFail();

        $order->update([
            'status' => Order::STATUS_DELIVERED,
        ]);

        return [$order, $product];
    }

    // Test 1: User can submit a review
    public function test_user_can_submit_product_review(): void
    {
        $user = User::factory()->create();

        [$order, $product] = $this->createDeliveredOrder($user);

        $response = $this->actingAs($user)
            ->postJson('/api/product-reviews', [
                'product_id' => $product->id,
                'order_id' => $order->id,
                'rating' => 5,
                'review' => 'Excellent product.',
            ]);

        $response->assertStatus(201);

        $this->assertDatabaseHas('product_reviews', [
            'user_id' => $user->id,
            'product_id' => $product->id,
            'order_id' => $order->id,
            'rating' => 5,
        ]);
    }

    // Test 2: User cannot review without purchasing the product
    public function test_user_cannot_review_product_not_in_delivered_order(): void
    {
        $user = User::factory()->create();

        [$order] = $this->createDeliveredOrder($user);

        $otherProduct = Product::factory()->create();

        $response = $this->actingAs($user)
            ->postJson('/api/product-reviews', [
                'product_id' => $otherProduct->id,
                'order_id' => $order->id,
                'rating' => 4,
                'review' => 'Good product.',
            ]);

        $response->assertStatus(403);
    }

    // Test 3: User cannot review another user's order
    public function test_user_cannot_review_another_users_order(): void
    {
        $user1 = User::factory()->create();
        $user2 = User::factory()->create();

        [$order, $product] = $this->createDeliveredOrder($user2);

        $response = $this->actingAs($user1)
            ->postJson('/api/product-reviews', [
                'product_id' => $product->id,
                'order_id' => $order->id,
                'rating' => 5,
                'review' => 'Good product.',
            ]);

        $response->assertStatus(403);
    }

    // Test 4: User cannot submit duplicate review
    public function test_user_cannot_submit_duplicate_review(): void
    {
        $user = User::factory()->create();

        [$order, $product] = $this->createDeliveredOrder($user);

        $reviewData = [
            'product_id' => $product->id,
            'order_id' => $order->id,
            'rating' => 5,
            'review' => 'Excellent product.',
        ];

        $this->actingAs($user)
            ->postJson('/api/product-reviews', $reviewData)
            ->assertStatus(201);

        $response = $this->actingAs($user)
            ->postJson('/api/product-reviews', $reviewData);

        $response->assertStatus(409);
    }

    // Test 5: User can update their own review
    public function test_user_can_update_own_review(): void
    {
        $user = User::factory()->create();

        [$order, $product] = $this->createDeliveredOrder($user);

        $review = ProductReview::create([
            'user_id' => $user->id,
            'product_id' => $product->id,
            'order_id' => $order->id,
            'rating' => 3,
            'review' => 'Average product.',
        ]);

        $response = $this->actingAs($user)
            ->putJson('/api/product-reviews/' . $review->id, [
                'rating' => 5,
                'review' => 'Excellent product.',
            ]);

        $response->assertStatus(200);

        $this->assertDatabaseHas('product_reviews', [
            'id' => $review->id,
            'rating' => 5,
            'review' => 'Excellent product.',
        ]);
    }

    // Test 6: User cannot update another user's review
    public function test_user_cannot_update_another_users_review(): void
    {
        $user1 = User::factory()->create();
        $user2 = User::factory()->create();

        [$order, $product] = $this->createDeliveredOrder($user2);

        $review = ProductReview::create([
            'user_id' => $user2->id,
            'product_id' => $product->id,
            'order_id' => $order->id,
            'rating' => 4,
            'review' => 'Good product.',
        ]);

        $response = $this->actingAs($user1)
            ->putJson('/api/product-reviews/' . $review->id, [
                'rating' => 1,
                'review' => 'Changed review.',
            ]);

        $response->assertStatus(404);
    }

    // Test 7: Anyone can view product reviews
    public function test_guest_can_view_product_reviews(): void
    {
        $user = User::factory()->create();

        [$order, $product] = $this->createDeliveredOrder($user);

        ProductReview::create([
            'user_id' => $user->id,
            'product_id' => $product->id,
            'order_id' => $order->id,
            'rating' => 5,
            'review' => 'Excellent product.',
        ]);

        $response = $this->getJson(
            '/api/products/' . $product->id . '/reviews'
        );

        $response->assertStatus(200);

        $response->assertJson([
            'success' => true,
            'average_rating' => 5,
            'total_reviews' => 1,
        ]);
    }

    // Test 8: Guest cannot submit a review
    public function test_guest_cannot_submit_product_review(): void
    {
        $user = User::factory()->create();

        [$order, $product] = $this->createDeliveredOrder($user);

        // Clear authenticated user from the test.
        $this->app['auth']->forgetGuards();

        $response = $this->postJson('/api/product-reviews', [
            'product_id' => $product->id,
            'order_id' => $order->id,
            'rating' => 5,
            'review' => 'Good product.',
        ]);

        $response->assertStatus(401);
    }
}
