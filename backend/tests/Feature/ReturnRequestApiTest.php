<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Product;
use App\Models\Address;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ReturnRequest;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReturnRequestApiTest extends TestCase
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
            'quantity' => 2,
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

        $orderItem = $order->items()->firstOrFail();

        return [$order, $orderItem];
    }

    private function returnData(OrderItem $item, int $quantity = 1): array
    {
        return [
            'reason' => 'Product is damaged.',
            'items' => [
                [
                    'order_item_id' => $item->id,
                    'quantity' => $quantity,
                ],
            ],
        ];
    }

    // Test 1: User can request a return
    public function test_user_can_request_product_return(): void
    {
        $user = User::factory()->create();

        [$order, $item] = $this->createDeliveredOrder($user);

        $response = $this->actingAs($user)
            ->postJson(
                '/api/orders/' . $order->id . '/return-requests',
                $this->returnData($item)
            );

        $response->assertStatus(201);

        $this->assertDatabaseHas('return_requests', [
            'order_id' => $order->id,
            'user_id' => $user->id,
            'status' => ReturnRequest::STATUS_PENDING,
        ]);
    }

    // Test 2: User cannot return another user's order
    public function test_user_cannot_request_return_for_another_users_order(): void
    {
        $user1 = User::factory()->create();
        $user2 = User::factory()->create();

        [$order, $item] = $this->createDeliveredOrder($user2);

        $response = $this->actingAs($user1)
            ->postJson(
                '/api/orders/' . $order->id . '/return-requests',
                $this->returnData($item)
            );

        $response->assertStatus(404);
    }

    // Test 3: Only delivered orders can be returned
    public function test_user_cannot_return_pending_order(): void
    {
        $user = User::factory()->create();

        [$order, $item] = $this->createDeliveredOrder($user);

        $order->update([
            'status' => Order::STATUS_PENDING,
        ]);

        $response = $this->actingAs($user)
            ->postJson(
                '/api/orders/' . $order->id . '/return-requests',
                $this->returnData($item)
            );

        $response->assertStatus(422);

        $response->assertJsonValidationErrors('order');
    }

    // Test 4: User cannot return more quantity than purchased
    public function test_user_cannot_return_more_than_purchased_quantity(): void
    {
        $user = User::factory()->create();

        [$order, $item] = $this->createDeliveredOrder($user);

        $response = $this->actingAs($user)
            ->postJson(
                '/api/orders/' . $order->id . '/return-requests',
                $this->returnData($item, 3)
            );

        $response->assertStatus(422);

        $response->assertJsonValidationErrors('items');
    }

    // Test 5: User can view their return requests
    public function test_user_can_view_their_return_requests(): void
    {
        $user = User::factory()->create();

        [$order, $item] = $this->createDeliveredOrder($user);

        $this->actingAs($user)
            ->postJson(
                '/api/orders/' . $order->id . '/return-requests',
                $this->returnData($item)
            )->assertStatus(201);

        $response = $this->actingAs($user)
            ->getJson('/api/return-requests');

        $response->assertStatus(200);
        $response->assertJsonPath('success', true);
    }

    // Test 6: User can view their return request details
    public function test_user_can_view_return_request_details(): void
    {
        $user = User::factory()->create();

        [$order, $item] = $this->createDeliveredOrder($user);

        $response = $this->actingAs($user)
            ->postJson(
                '/api/orders/' . $order->id . '/return-requests',
                $this->returnData($item)
            );

        $returnId = $response->json('data.id');

        $response = $this->actingAs($user)
            ->getJson('/api/return-requests/' . $returnId);

        $response->assertStatus(200);
        $response->assertJsonPath('data.id', $returnId);
    }

    // Test 7: User cannot view another user's return request
    public function test_user_cannot_view_another_users_return_request(): void
    {
        $user1 = User::factory()->create();
        $user2 = User::factory()->create();

        [$order, $item] = $this->createDeliveredOrder($user2);

        $response = $this->actingAs($user2)
            ->postJson(
                '/api/orders/' . $order->id . '/return-requests',
                $this->returnData($item)
            );

        $returnId = $response->json('data.id');

        $response = $this->actingAs($user1)
            ->getJson('/api/return-requests/' . $returnId);

        $response->assertStatus(404);
    }

    // Test 8: User can cancel pending return request
    public function test_user_can_cancel_pending_return_request(): void
    {
        $user = User::factory()->create();

        [$order, $item] = $this->createDeliveredOrder($user);

        $response = $this->actingAs($user)
            ->postJson(
                '/api/orders/' . $order->id . '/return-requests',
                $this->returnData($item)
            );

        $returnId = $response->json('data.id');

        $response = $this->actingAs($user)
            ->postJson('/api/return-requests/' . $returnId . '/cancel');

        $response->assertStatus(200);

        $this->assertDatabaseHas('return_requests', [
            'id' => $returnId,
            'status' => ReturnRequest::STATUS_CANCELLED,
        ]);
    }

    // Test 9: Guest cannot submit return request
    public function test_guest_cannot_submit_return_request(): void
    {
        $user = User::factory()->create();

        [$order, $item] = $this->createDeliveredOrder($user);

        $this->app['auth']->forgetGuards();

        $response = $this->postJson(
            '/api/orders/' . $order->id . '/return-requests',
            $this->returnData($item)
        );

        $response->assertStatus(401);
    }
}
