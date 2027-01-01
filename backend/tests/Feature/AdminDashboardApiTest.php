<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Order;
use App\Models\Product;
use App\Models\Address;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminDashboardApiTest extends TestCase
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

    // Create delivery address
    private function createAddress(User $user): Address
    {
        return Address::factory()->create([
            'user_id' => $user->id,
        ]);
    }

    // Create order using cart and checkout API
    private function createOrder(
        User $user,
        string $status,
        float $totalAmount,
        ?string $createdAt = null
    ): Order {

        $address = $this->createAddress($user);

        $product = Product::factory()->create([
            'price' => 200,
            'stock' => 10,
            'is_active' => true,
        ]);

        // Add product to cart
        $this->actingAs($user)->postJson('/api/cart/items', [
            'product_id' => $product->id,
            'quantity' => 1,
        ]);

        // Create order
        $this->actingAs($user)->postJson('/api/orders', [
            'address_id' => $address->id,
        ])->assertCreated();

        // Get created order
        $order = Order::where('user_id', $user->id)
            ->latest('id')
            ->firstOrFail();

        // Update order status and amount
        $order->update([
            'status' => $status,
            'total_amount' => $totalAmount,
        ]);

        // Update order creation date if provided
        if ($createdAt) {
            $order->created_at = $createdAt;
            $order->save();
        }

        return $order;
    }

    // 1. Admin can view dashboard statistics
    public function test_admin_can_view_dashboard_statistics(): void
    {
        $admin = $this->createAdmin();

        User::factory()->count(3)->create();

        Product::factory()->count(2)->create();

        $customer = User::factory()->create();

        $this->createOrder(
            $customer,
            Order::STATUS_PENDING,
            250
        );

        $this->createOrder(
            $customer,
            Order::STATUS_PENDING,
            350
        );

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/dashboard');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.total_customers', 4)
            ->assertJsonPath('data.total_products', 4)
            ->assertJsonPath('data.total_orders', 2)
            ->assertJsonPath('data.pending_orders', 2);
    }

    // 2. Dashboard does not count admin users as customers
    public function test_dashboard_does_not_count_admin_users_as_customers(): void
    {
        $admin = $this->createAdmin();

        User::factory()->count(2)->create();

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/dashboard');

        $response->assertOk()
            ->assertJsonPath('data.total_customers', 2);
    }

    // 3. Normal user cannot access dashboard
    public function test_normal_user_cannot_access_dashboard(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)
            ->getJson('/api/admin/dashboard');

        $response->assertForbidden();
    }

    // 4. Guest cannot access dashboard
    public function test_guest_cannot_access_dashboard(): void
    {
        $response = $this->getJson('/api/admin/dashboard');

        $response->assertUnauthorized();
    }

    // 5. Admin can view sales report
    public function test_admin_can_view_sales_report(): void
    {
        $admin = $this->createAdmin();

        $customer = User::factory()->create();

        $this->createOrder(
            $customer,
            Order::STATUS_DELIVERED,
            1500
        );

        $this->createOrder(
            $customer,
            Order::STATUS_DELIVERED,
            2500
        );

        $this->createOrder(
            $customer,
            Order::STATUS_PENDING,
            1000
        );

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/sales-report');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.total_revenue', '4000.00')
            ->assertJsonPath('data.delivered_orders', 2)
            ->assertJsonPath('data.pending_orders', 1);
    }

    // 6. Sales report filters orders by date
    public function test_sales_report_filters_orders_by_date(): void
    {
        $admin = $this->createAdmin();

        $customer = User::factory()->create();

        $this->createOrder(
            $customer,
            Order::STATUS_DELIVERED,
            2000,
            '2026-12-10 10:00:00'
        );

        $this->createOrder(
            $customer,
            Order::STATUS_DELIVERED,
            3000,
            '2026-12-20 10:00:00'
        );

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/sales-report?from_date=2026-12-15&to_date=2026-12-25');

        $response->assertOk()
            ->assertJsonPath('data.total_revenue', '3000.00')
            ->assertJsonPath('data.delivered_orders', 1)
            ->assertJsonPath('data.filters.from_date', '2026-12-15')
            ->assertJsonPath('data.filters.to_date', '2026-12-25');
    }

    // 7. Sales report includes monthly revenue
    public function test_sales_report_returns_monthly_revenue(): void
    {
        $admin = $this->createAdmin();

        $customer = User::factory()->create();

        $this->createOrder(
            $customer,
            Order::STATUS_DELIVERED,
            2000,
            '2026-12-10 10:00:00'
        );

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/sales-report');

        $response->assertOk()
            ->assertJsonPath('data.monthly_revenue.0.year', 2026)
            ->assertJsonPath('data.monthly_revenue.0.month', 12)
            ->assertJsonPath('data.monthly_revenue.0.revenue', '2000.00');
    }

    // 8. Invalid date format is rejected
    public function test_sales_report_rejects_invalid_date_format(): void
    {
        $admin = $this->createAdmin();

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/sales-report?from_date=10-12-2026');

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['from_date']);
    }

    // 9. End date cannot be before start date
    public function test_sales_report_rejects_to_date_before_from_date(): void
    {
        $admin = $this->createAdmin();

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/sales-report?from_date=2026-12-20&to_date=2026-12-10');

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['to_date']);
    }

    // 10. Normal user cannot access sales report
    public function test_normal_user_cannot_access_sales_report(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)
            ->getJson('/api/admin/sales-report');

        $response->assertForbidden();
    }

    // 11. Guest cannot access sales report
    public function test_guest_cannot_access_sales_report(): void
    {
        $response = $this->getJson('/api/admin/sales-report');

        $response->assertUnauthorized();
    }
}
