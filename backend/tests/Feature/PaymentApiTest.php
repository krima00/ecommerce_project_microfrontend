<?php

namespace Tests\Feature;

use App\Models\Address;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PaymentApiTest extends TestCase
{
    use RefreshDatabase;

    private function createPaidOrPendingOrder(User $user): Order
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
        ]);

        $this->actingAs($user)->postJson('/api/orders', [
            'address_id' => $address->id,
        ])->assertStatus(201);

        return Order::where('user_id', $user->id)
            ->latest('id')
            ->firstOrFail();
    }

    // Test 1: User can view payment details
    public function test_user_can_view_payment_details(): void
    {
        $user = User::factory()->create();

        $order = $this->createPaidOrPendingOrder($user);

        $response = $this->actingAs($user)
            ->getJson('/api/orders/' . $order->id . '/payment');

        $response->assertStatus(200);

        $response->assertJson([
            'success' => true,
            'message' => 'Payment details retrieved successfully.',
            'data' => [
                'payment_method' => Payment::METHOD_COD,
                'payment_status' => Payment::STATUS_PENDING,
            ],
        ]);
    }

    // Test 2: User cannot view another user's payment
    public function test_user_cannot_view_another_users_payment(): void
    {
        $user1 = User::factory()->create();
        $user2 = User::factory()->create();

        $order = $this->createPaidOrPendingOrder($user2);

        $response = $this->actingAs($user1)
            ->getJson('/api/orders/' . $order->id . '/payment');

        $response->assertStatus(404);
    }

    // Test 3: Guest cannot view payment
    public function test_guest_cannot_view_payment(): void
    {
        $response = $this->getJson('/api/orders/1/payment');

        $response->assertStatus(401);
    }

    // Test 4: User cannot download receipt before payment
    public function test_user_cannot_download_receipt_before_payment(): void
    {
        $user = User::factory()->create();

        $order = $this->createPaidOrPendingOrder($user);

        $response = $this->actingAs($user)
            ->getJson('/api/orders/' . $order->id . '/receipt');

        $response->assertStatus(422);

        $response->assertJson([
            'success' => false,
            'message' => 'Receipt is available only after payment is completed.',
        ]);
    }

    // Test 5: User cannot download another user's receipt
    public function test_user_cannot_download_another_users_receipt(): void
    {
        $user1 = User::factory()->create();
        $user2 = User::factory()->create();

        $order = $this->createPaidOrPendingOrder($user2);

        $response = $this->actingAs($user1)
            ->getJson('/api/orders/' . $order->id . '/receipt');

        $response->assertStatus(404);
    }

    // Test 6: Guest cannot download receipt
    public function test_guest_cannot_download_receipt(): void
    {
        $response = $this->getJson('/api/orders/1/receipt');

        $response->assertStatus(401);
    }

    // Admin side payment tests
    private function createAdmin(): User
    {
        $admin = User::factory()->create();

        $admin->forceFill([
            'is_admin' => true,
        ])->save();

        return $admin;
    }

    public function test_admin_can_mark_delivered_order_payment_as_paid(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create();

        $order = $this->createPaidOrPendingOrder($user);

        $order->update([
            'status' => Order::STATUS_DELIVERED,
        ]);

        $payment = $order->payment;

        $response = $this->actingAs($admin)
            ->putJson('/api/admin/payments/' . $payment->id . '/mark-paid');

        $response->assertStatus(200);

        $this->assertDatabaseHas('payments', [
            'id' => $payment->id,
            'payment_status' => Payment::STATUS_PAID,
        ]);
    }

    public function test_admin_cannot_mark_payment_paid_before_order_delivery(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create();

        $order = $this->createPaidOrPendingOrder($user);

        $response = $this->actingAs($admin)
            ->putJson('/api/admin/payments/' . $order->payment->id . '/mark-paid');

        $response->assertStatus(422);

        $this->assertDatabaseHas('payments', [
            'id' => $order->payment->id,
            'payment_status' => Payment::STATUS_PENDING,
        ]);
    }

    public function test_admin_cannot_mark_already_paid_payment_again(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create();

        $order = $this->createPaidOrPendingOrder($user);

        $order->update([
            'status' => Order::STATUS_DELIVERED,
        ]);

        $order->payment->update([
            'payment_status' => Payment::STATUS_PAID,
        ]);

        $response = $this->actingAs($admin)
            ->putJson('/api/admin/payments/' . $order->payment->id . '/mark-paid');

        $response->assertStatus(422);
    }

    public function test_admin_cannot_mark_cancelled_payment_as_paid(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create();

        $order = $this->createPaidOrPendingOrder($user);

        $order->update([
            'status' => Order::STATUS_DELIVERED,
        ]);

        $order->payment->update([
            'payment_status' => Payment::STATUS_CANCELLED,
        ]);

        $response = $this->actingAs($admin)
            ->putJson('/api/admin/payments/' . $order->payment->id . '/mark-paid');

        $response->assertStatus(422);
    }

    public function test_admin_can_view_all_payments(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create();

        $this->createPaidOrPendingOrder($user);

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/payments');

        $response->assertStatus(200);

        $response->assertJson([
            'success' => true,
            'message' => 'Payments retrieved successfully.',
        ]);
    }

    public function test_normal_user_cannot_access_admin_payment_apis(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)
            ->getJson('/api/admin/payments');

        $response->assertStatus(403);

        $response->assertJson([
            'success' => false,
            'message' => 'Unauthorized. Admin access only.',
        ]);
    }
}