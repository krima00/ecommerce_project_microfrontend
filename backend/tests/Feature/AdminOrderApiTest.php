<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Product;
use App\Models\Address;
use App\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminOrderApiTest extends TestCase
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

    // Create an order for a customer
    private function createOrder(User $user): Order
    {
        $address = Address::factory()->create([
            'user_id' => $user->id,
        ]);

        $product = Product::factory()->create([
            'price' => 200,
            'stock' => 10,
            'is_active' => true,
        ]);

        $this->actingAs($user)
            ->postJson('/api/cart/items', [
                'product_id' => $product->id,
                'quantity' => 2,
            ])->assertStatus(201);

        $this->postJson('/api/orders', [
            'address_id' => $address->id,
        ])->assertStatus(201);

        return Order::where('user_id', $user->id)
            ->latest('id')
            ->firstOrFail();
    }

    // Admin can view all orders
    public function test_admin_can_view_all_orders(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create();

        $this->createOrder($user);

        $this->actingAs($admin)
            ->getJson('/api/admin/orders')
            ->assertOk()
            ->assertJsonPath('success', true);
    }

    // Admin can view order details
    public function test_admin_can_view_order_details(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create();

        $order = $this->createOrder($user);

        $this->actingAs($admin)
            ->getJson("/api/admin/orders/{$order->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $order->id);
    }

    // Normal user cannot view all orders through admin API
    public function test_normal_user_cannot_view_admin_orders(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->getJson('/api/admin/orders')
            ->assertForbidden();
    }

    // Normal user cannot view admin order details
    public function test_normal_user_cannot_view_admin_order_details(): void
    {
        $user = User::factory()->create();
        $customer = User::factory()->create();

        $order = $this->createOrder($customer);

        $this->actingAs($user)
            ->getJson("/api/admin/orders/{$order->id}")
            ->assertForbidden();
    }

    // Guest cannot view admin orders
    public function test_guest_cannot_view_admin_orders(): void
    {
        $this->getJson('/api/admin/orders')
            ->assertUnauthorized();
    }

    // Guest cannot view admin order details
    public function test_guest_cannot_view_admin_order_details(): void
    {
        $user = User::factory()->create();
        $order = $this->createOrder($user);

        $this->app['auth']->forgetGuards();

        $this->getJson("/api/admin/orders/{$order->id}")
            ->assertUnauthorized();
    }


    // Admin can update order through all allowed statuses
    public function test_admin_can_update_order_through_allowed_statuses(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create();

        $order = $this->createOrder($user);

        $statuses = [
            'confirmed',
            'processing',
            'shipped',
            'delivered',
        ];

        foreach ($statuses as $status) {
            $this->actingAs($admin)
                ->putJson("/api/admin/orders/{$order->id}/status", [
                    'status' => $status,
                ])
                ->assertOk()
                ->assertJsonPath('data.status', $status);
        }

        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'status' => 'delivered',
        ]);
    }

    // Admin cannot skip order status
    public function test_admin_cannot_skip_order_status(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create();

        $order = $this->createOrder($user);

        $this->actingAs($admin)
            ->putJson("/api/admin/orders/{$order->id}/status", [
                'status' => 'shipped',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('status');
    }

    // Invalid status is rejected
    public function test_admin_cannot_set_invalid_order_status(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create();

        $order = $this->createOrder($user);

        $this->actingAs($admin)
            ->putJson("/api/admin/orders/{$order->id}/status", [
                'status' => 'completed',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('status');
    }

    // Normal user cannot update order status
    public function test_normal_user_cannot_update_order_status(): void
    {
        $user = User::factory()->create();
        $customer = User::factory()->create();

        $order = $this->createOrder($customer);

        $this->actingAs($user)
            ->putJson("/api/admin/orders/{$order->id}/status", [
                'status' => 'confirmed',
            ])
            ->assertForbidden();
    }

    // Guest cannot update order status
    public function test_guest_cannot_update_order_status(): void
    {
        $user = User::factory()->create();
        $order = $this->createOrder($user);

        $this->app['auth']->forgetGuards();

        $this->putJson("/api/admin/orders/{$order->id}/status", [
            'status' => 'confirmed',
        ])->assertUnauthorized();
    }



    // Admin can search orders by order number
    public function test_admin_can_search_orders_by_order_number(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create();

        $order = $this->createOrder($user);

        $this->actingAs($admin)
            ->getJson('/api/admin/orders?search=' . $order->order_number)
            ->assertOk()
            ->assertJsonPath('data.data.0.id', $order->id);
    }

    // Admin can search orders by customer name
    public function test_admin_can_search_orders_by_customer_name(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create([
            'name' => 'Test Customer',
        ]);

        $order = $this->createOrder($user);

        $this->actingAs($admin)
            ->getJson('/api/admin/orders?search=Test Customer')
            ->assertOk()
            ->assertJsonPath('data.data.0.id', $order->id);
    }

    // Admin can filter orders by status
    public function test_admin_can_filter_orders_by_status(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create();

        $order = $this->createOrder($user);

        $this->actingAs($admin)
            ->getJson('/api/admin/orders?status=pending')
            ->assertOk()
            ->assertJsonPath('data.data.0.id', $order->id);
    }

    // Admin can filter orders by payment status
    public function test_admin_can_filter_orders_by_payment_status(): void
    {
        $admin = $this->createAdmin();
        $user = User::factory()->create();

        $order = $this->createOrder($user);

        $this->actingAs($admin)
            ->getJson('/api/admin/orders?payment_status=pending')
            ->assertOk()
            ->assertJsonPath('data.data.0.id', $order->id);
    }


}
