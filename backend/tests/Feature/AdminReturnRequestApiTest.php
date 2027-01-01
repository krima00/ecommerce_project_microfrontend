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

class AdminReturnRequestApiTest extends TestCase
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

    // Create a delivered order and return request
    private function createReturnRequest(User $user): ReturnRequest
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

        $this->postJson('/api/orders', [
            'address_id' => $address->id,
        ])->assertStatus(201);

        $order = Order::where('user_id', $user->id)
            ->latest('id')
            ->firstOrFail();

        $order->update([
            'status' => Order::STATUS_DELIVERED,
        ]);

        $orderItem = OrderItem::where('order_id', $order->id)
            ->firstOrFail();

        $this->postJson("/api/orders/{$order->id}/return-requests", [
            'reason' => 'Product is damaged.',
            'items' => [
                [
                    'order_item_id' => $orderItem->id,
                    'quantity' => 1,
                ],
            ],
        ])->assertStatus(201);

        return ReturnRequest::where('order_id', $order->id)
            ->firstOrFail();
    }

    // Admin can view all return requests
    public function test_admin_can_view_all_return_requests(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create();

        $this->createReturnRequest($user);

        $this->actingAs($admin)
            ->getJson('/api/admin/return-requests')
            ->assertOk()
            ->assertJsonPath('success', true);
    }

    // Admin can view return request details
    public function test_admin_can_view_return_request_details(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create();

        $returnRequest = $this->createReturnRequest($user);

        $this->actingAs($admin)
            ->getJson("/api/admin/return-requests/{$returnRequest->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $returnRequest->id);
    }

    // Admin can approve pending request
    public function test_admin_can_approve_return_request(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create();

        $returnRequest = $this->createReturnRequest($user);

        $this->actingAs($admin)
            ->postJson("/api/admin/return-requests/{$returnRequest->id}/approve", [
                'admin_note' => 'Approved.',
            ])
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseHas('return_requests', [
            'id' => $returnRequest->id,
            'status' => ReturnRequest::STATUS_APPROVED,
        ]);
    }

    // Admin can reject pending request
    public function test_admin_can_reject_return_request(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create();

        $returnRequest = $this->createReturnRequest($user);

        $this->actingAs($admin)
            ->postJson("/api/admin/return-requests/{$returnRequest->id}/reject", [
                'admin_note' => 'Request rejected.',
            ])
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseHas('return_requests', [
            'id' => $returnRequest->id,
            'status' => ReturnRequest::STATUS_REJECTED,
        ]);
    }

    // Normal user cannot access admin API
    public function test_normal_user_cannot_access_admin_return_requests(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->getJson('/api/admin/return-requests')
            ->assertForbidden();
    }

    // Guest cannot access admin API
    public function test_guest_cannot_access_admin_return_requests(): void
    {
        $this->getJson('/api/admin/return-requests')
            ->assertUnauthorized();
    }
}
