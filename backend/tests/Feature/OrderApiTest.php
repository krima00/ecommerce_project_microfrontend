<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Product;
use App\Models\Address;
use App\Models\Order;
use App\Models\Payment;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrderApiTest extends TestCase
{
    use RefreshDatabase;

    private function createAddress(User $user): Address
    {
        return Address::factory()->create([
            'user_id' => $user->id,
        ]);
    }

    private function addProductToCart(User $user, Product $product, int $quantity): void
    {
        $this->actingAs($user)->postJson('/api/cart/items', [
            'product_id' => $product->id,
            'quantity' => $quantity,
        ]);
    }

    public function test_user_can_create_order(): void
    {
        $user = User::factory()->create();

        $address = $this->createAddress($user);

        $product = Product::factory()->create([
            'price' => 200,
            'stock' => 10,
            'is_active' => true,
        ]);

        $this->addProductToCart($user, $product, 2);

        $response = $this->actingAs($user)->postJson('/api/orders', [
            'address_id' => $address->id,
        ]);

        $response->assertCreated();

        $response->assertJson([
            'success' => true,
            'message' => 'Order created successfully.',
        ]);

        $this->assertDatabaseHas('orders', [
            'user_id' => $user->id,
            'address_id' => $address->id,
            'subtotal' => '400.00',
            'shipping_amount' => '50.00',
            'total_amount' => '450.00',
            'status' => Order::STATUS_PENDING,
        ]);

        $this->assertDatabaseHas('order_items', [
            'product_id' => $product->id,
            'quantity' => 2,
            'unit_price' => '200.00',
            'line_total' => '400.00',
        ]);

        $this->assertDatabaseHas('payments', [
            'payment_method' => Payment::METHOD_COD,
            'payment_status' => Payment::STATUS_PENDING,
            'total_amount' => '450.00',
        ]);
    }

    public function test_user_cannot_create_order_with_empty_cart(): void
    {
        $user = User::factory()->create();

        $address = $this->createAddress($user);

        $response = $this->actingAs($user)->postJson('/api/orders', [
            'address_id' => $address->id,
        ]);

        $response->assertStatus(422);

        $response->assertJsonValidationErrors('cart');
    }

    public function test_user_cannot_create_order_using_another_users_address(): void
    {
        $user1 = User::factory()->create();
        $user2 = User::factory()->create();

        $address = $this->createAddress($user2);

        $response = $this->actingAs($user1)->postJson('/api/orders', [
            'address_id' => $address->id,
        ]);

        $response->assertNotFound();
    }


    public function test_user_cannot_order_inactive_product(): void
    {
        $user = User::factory()->create();

        $address = $this->createAddress($user);

        // Initially create an active product.
        $product = Product::factory()->create([
            'stock' => 10,
            'is_active' => true,
        ]);

        // Add product to cart.
        $this->addProductToCart($user, $product, 1);

        // Deactivate product after adding it to cart.
        $product->update([
            'is_active' => false,
        ]);

        // Try creating order.
        $response = $this->actingAs($user)->postJson('/api/orders', [
            'address_id' => $address->id,
        ]);

        $response->assertStatus(422);

        $response->assertJsonValidationErrors('product');
    }


    public function test_user_cannot_order_more_than_available_stock(): void
    {
        $user = User::factory()->create();

        $address = $this->createAddress($user);

        $product = Product::factory()->create([
            'stock' => 5,
            'is_active' => true,
        ]);

        $this->addProductToCart($user, $product, 5);

        // Reduce stock after adding product to cart.
        $product->update(['stock' => 2]);

        $response = $this->actingAs($user)->postJson('/api/orders', [
            'address_id' => $address->id,
        ]);

        $response->assertStatus(422);

        $response->assertJsonValidationErrors('stock');
    }


    private function createOrderForUser(User $user): Order
    {
        $address = $this->createAddress($user);

        $product = Product::factory()->create([
            'price' => 200,
            'stock' => 10,
            'is_active' => true,
        ]);

        $this->addProductToCart($user, $product, 2);

        $this->actingAs($user)->postJson('/api/orders', [
            'address_id' => $address->id,
        ])->assertStatus(201);

        return Order::where('user_id', $user->id)->latest('id')->firstOrFail();
    }

    public function test_user_can_view_their_orders(): void
    {
        $user = User::factory()->create();

        $this->createOrderForUser($user);

        $response = $this->actingAs($user)->getJson('/api/orders');

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'message' => 'Orders retrieved successfully.',
        ]);
    }

    public function test_user_can_view_their_order_details(): void
    {
        $user = User::factory()->create();

        $order = $this->createOrderForUser($user);

        $response = $this->actingAs($user)
            ->getJson('/api/orders/' . $order->id);

        $response->assertStatus(200);

        $response->assertJson([
            'success' => true,
            'message' => 'Order details retrieved successfully.',
        ]);

        $response->assertJsonPath('data.id', $order->id);
    }

    public function test_user_cannot_view_another_users_order(): void
    {
        $user1 = User::factory()->create();
        $user2 = User::factory()->create();

        $order = $this->createOrderForUser($user2);

        $response = $this->actingAs($user1)
            ->getJson('/api/orders/' . $order->id);

        $response->assertStatus(404);
    }

    public function test_guest_cannot_view_orders(): void
    {
        $response = $this->getJson('/api/orders');

        $response->assertStatus(401);
    }

    public function test_user_can_cancel_pending_order(): void
    {
        $user = User::factory()->create();

        $order = $this->createOrderForUser($user);

        $response = $this->actingAs($user)
            ->postJson('/api/orders/' . $order->id . '/cancel');

        $response->assertStatus(200);

        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'status' => Order::STATUS_CANCELLED,
        ]);
    }

    public function test_product_stock_is_restored_after_order_cancellation(): void
    {
        $user = User::factory()->create();

        $order = $this->createOrderForUser($user);

        $orderItem = $order->items()->first();

        $product = Product::findOrFail($orderItem->product_id);

        // Stock was 10 before ordering.
        // Ordering 2 products reduces it to 8.
        $this->assertEquals(8, $product->fresh()->stock);

        $this->actingAs($user)
            ->postJson('/api/orders/' . $order->id . '/cancel')
            ->assertStatus(200);

        // Cancellation restores stock to 10.
        $this->assertEquals(10, $product->fresh()->stock);
    }

    public function test_payment_status_changes_to_cancelled_after_order_cancellation(): void
    {
        $user = User::factory()->create();

        $order = $this->createOrderForUser($user);

        $this->actingAs($user)
            ->postJson('/api/orders/' . $order->id . '/cancel')
            ->assertStatus(200);

        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'payment_status' => Payment::STATUS_CANCELLED,
        ]);
    }

    public function test_user_cannot_cancel_another_users_order(): void
    {
        $user1 = User::factory()->create();
        $user2 = User::factory()->create();

        $order = $this->createOrderForUser($user2);

        $response = $this->actingAs($user1)
            ->postJson('/api/orders/' . $order->id . '/cancel');

        $response->assertStatus(404);

        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'status' => Order::STATUS_PENDING,
        ]);
    }

    public function test_user_cannot_cancel_confirmed_order(): void
    {
        $user = User::factory()->create();

        $order = $this->createOrderForUser($user);

        $order->update([
            'status' => Order::STATUS_CONFIRMED,
        ]);

        $response = $this->actingAs($user)
            ->postJson('/api/orders/' . $order->id . '/cancel');

        $response->assertStatus(422);

        $response->assertJsonValidationErrors('order');

        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'status' => Order::STATUS_CONFIRMED,
        ]);
    }




}
