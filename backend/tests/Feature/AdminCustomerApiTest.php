<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminCustomerApiTest extends TestCase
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

    // 1. Admin can view all customers
    public function test_admin_can_view_all_customers(): void
    {
        $admin = $this->createAdmin();

        User::factory()->count(3)->create();

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/customers');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonCount(3, 'data.data');
    }

    // 2. Admin users are not included in customer list
    public function test_admin_list_does_not_include_admin_users(): void
    {
        $admin = $this->createAdmin();

        User::factory()->count(2)->create();

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/customers');

        $response->assertOk()
            ->assertJsonCount(2, 'data.data');

        $this->assertDatabaseHas('users', [
            'id' => $admin->id,
            'is_admin' => true,
        ]);
    }

    // 3. Admin can search customers by name
    public function test_admin_can_search_customers_by_name(): void
    {
        $admin = $this->createAdmin();

        User::factory()->create([
            'name' => 'Rahul Sharma',
        ]);

        User::factory()->create([
            'name' => 'Amit Patel',
        ]);

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/customers?search=Rahul');

        $response->assertOk()
            ->assertJsonCount(1, 'data.data')
            ->assertJsonPath('data.data.0.name', 'Rahul Sharma');
    }

    // 4. Admin can search customers by email
    public function test_admin_can_search_customers_by_email(): void
    {
        $admin = $this->createAdmin();

        User::factory()->create([
            'email' => 'rahul@example.com',
        ]);

        User::factory()->create([
            'email' => 'amit@example.com',
        ]);

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/customers?search=rahul@example.com');

        $response->assertOk()
            ->assertJsonCount(1, 'data.data')
            ->assertJsonPath(
                'data.data.0.email',
                'rahul@example.com'
            );
    }

    // 5. Admin cannot search with invalid data
    public function test_admin_cannot_search_customers_with_invalid_data(): void
    {
        $admin = $this->createAdmin();

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/customers?search[]=Rahul');

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['search']);
    }

    // 6. Admin can view customer details
    public function test_admin_can_view_customer_details(): void
    {
        $admin = $this->createAdmin();

        $customer = User::factory()->create();

        $response = $this->actingAs($admin)
            ->getJson("/api/admin/customers/{$customer->id}");

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.customer.id', $customer->id)
            ->assertJsonPath('data.customer.email', $customer->email)
            ->assertJsonPath('data.total_spent', '0.00');
    }

    // 7. Admin cannot view another admin as a customer
    public function test_admin_cannot_view_admin_user_as_customer(): void
    {
        $admin = $this->createAdmin();

        $anotherAdmin = $this->createAdmin();

        $response = $this->actingAs($admin)
            ->getJson("/api/admin/customers/{$anotherAdmin->id}");

        $response->assertNotFound();
    }

    // 8. Normal user cannot access admin customers
    public function test_normal_user_cannot_access_admin_customers(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)
            ->getJson('/api/admin/customers');

        $response->assertForbidden();
    }
}
