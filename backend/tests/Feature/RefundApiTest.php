<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Product;
use App\Models\Address;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ReturnRequest;
use App\Models\Refund;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RefundApiTest extends TestCase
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

    // Create a pending return request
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

    // Approve a return request
    private function approveReturnRequest(ReturnRequest $returnRequest): void
    {
        $admin = $this->createAdmin();

        $this->actingAs($admin)
            ->postJson("/api/admin/return-requests/{$returnRequest->id}/approve")
            ->assertOk();
    }

    // Mark products as received
    private function receiveReturnRequest(ReturnRequest $returnRequest): void
    {
        $this->actingAs($this->createAdmin())
            ->postJson("/api/admin/return-requests/{$returnRequest->id}/approve")
            ->assertOk();

        $this->postJson("/api/admin/return-requests/{$returnRequest->id}/received")
            ->assertOk();
    }

    // Admin can mark approved products as received
    public function test_admin_can_mark_returned_products_as_received(): void
    {
        $user = User::factory()->create();
        $returnRequest = $this->createReturnRequest($user);

        $this->receiveReturnRequest($returnRequest);

        $this->assertDatabaseHas('return_requests', [
            'id' => $returnRequest->id,
            'status' => ReturnRequest::STATUS_RECEIVED,
        ]);
    }

    // Refund record is created with correct amount
    public function test_refund_is_created_with_correct_amount(): void
    {
        $user = User::factory()->create();
        $returnRequest = $this->createReturnRequest($user);

        $this->receiveReturnRequest($returnRequest);

        $this->assertDatabaseHas('refunds', [
            'return_request_id' => $returnRequest->id,
            'amount' => 200,
            'status' => Refund::STATUS_PENDING,
        ]);
    }

    // Cannot receive products before approval
    public function test_admin_cannot_receive_pending_return_request(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create();

        $returnRequest = $this->createReturnRequest($user);

        $this->actingAs($admin)
            ->postJson("/api/admin/return-requests/{$returnRequest->id}/received")
            ->assertUnprocessable()
            ->assertJsonValidationErrors('status');
    }

    // Admin can process a refund
    public function test_admin_can_process_refund(): void
    {
        $user = User::factory()->create();
        $returnRequest = $this->createReturnRequest($user);

        $this->receiveReturnRequest($returnRequest);

        $refund = Refund::where(
            'return_request_id',
            $returnRequest->id
        )->firstOrFail();

        $admin = $this->createAdmin();

        $this->actingAs($admin)
            ->postJson("/api/admin/return-requests/{$returnRequest->id}/process-refund", [
                'refund_method' => 'Bank Transfer',
                'transaction_reference' => 'TXN123456',
            ])
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseHas('refunds', [
            'id' => $refund->id,
            'status' => Refund::STATUS_COMPLETED,
            'refund_method' => 'Bank Transfer',
            'transaction_reference' => 'TXN123456',
        ]);

        $this->assertDatabaseHas('return_requests', [
            'id' => $returnRequest->id,
            'status' => ReturnRequest::STATUS_COMPLETED,
        ]);
    }

    // Cannot process refund before products are received
    public function test_admin_cannot_process_refund_before_products_are_received(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create();

        $returnRequest = $this->createReturnRequest($user);

        $this->actingAs($admin)
            ->postJson("/api/admin/return-requests/{$returnRequest->id}/process-refund", [
                'refund_method' => 'Bank Transfer',
                'transaction_reference' => 'TXN123456',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('status');
    }

    // Cannot process the same refund twice
    public function test_admin_cannot_process_refund_twice(): void
    {
        $user = User::factory()->create();
        $returnRequest = $this->createReturnRequest($user);

        $this->receiveReturnRequest($returnRequest);

        $admin = $this->createAdmin();

        $this->actingAs($admin)
            ->postJson("/api/admin/return-requests/{$returnRequest->id}/process-refund", [
                'refund_method' => 'Bank Transfer',
                'transaction_reference' => 'TXN123456',
            ])
            ->assertOk();

        $this->postJson("/api/admin/return-requests/{$returnRequest->id}/process-refund", [
            'refund_method' => 'Bank Transfer',
            'transaction_reference' => 'TXN123456',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('status');
        ;
    }

    // Normal user cannot process refunds
    public function test_normal_user_cannot_process_refund(): void
    {
        $user = User::factory()->create();
        $returnRequest = $this->createReturnRequest($user);

        $this->actingAs($user)
            ->postJson("/api/admin/return-requests/{$returnRequest->id}/process-refund", [
                'refund_method' => 'Bank Transfer',
                'transaction_reference' => 'TXN123456',
            ])
            ->assertForbidden();
    }

    // Guest cannot process refunds
    public function test_guest_cannot_process_refund(): void
    {
        $user = User::factory()->create();
        $returnRequest = $this->createReturnRequest($user);

        $this->app['auth']->forgetGuards();

        $this->postJson("/api/admin/return-requests/{$returnRequest->id}/process-refund", [
            'refund_method' => 'Bank Transfer',
            'transaction_reference' => 'TXN123456',
        ])->assertUnauthorized();
    }
}
