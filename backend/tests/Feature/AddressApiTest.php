<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Address;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AddressApiTest extends TestCase
{
    use RefreshDatabase;

    private function addressData(): array
    {
        return [
            'full_name' => 'Rahul Sharma',
            'phone' => '9876543210',
            'address_line1' => '123 Main Street',
            'address_line2' => 'Near City Mall',
            'city' => 'Ahmedabad',
            'state' => 'Gujarat',
            'postal_code' => '380001',
            'country' => 'India',
            'is_default' => true,
        ];
    }

    public function test_user_can_add_address(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->postJson(
            '/api/addresses',
            $this->addressData()
        );

        $response->assertStatus(201);

        $response->assertJson([
            'success' => true,
            'message' => 'Address added successfully.',
        ]);

        $this->assertDatabaseHas('addresses', [
            'user_id' => $user->id,
            'full_name' => 'Rahul Sharma',
        ]);
    }

    public function test_user_can_view_addresses(): void
    {
        $user = User::factory()->create();

        Address::factory()->create([
            'user_id' => $user->id,
        ]);

        $response = $this->actingAs($user)->getJson(
            '/api/addresses'
        );

        $response->assertStatus(200);

        $response->assertJson([
            'success' => true,
            'message' => 'Addresses retrieved successfully.',
        ]);
    }

    public function test_user_can_update_address(): void
    {
        $user = User::factory()->create();

        $address = Address::factory()->create([
            'user_id' => $user->id,
        ]);

        $response = $this->actingAs($user)->putJson(
            '/api/addresses/' . $address->id,
            ['city' => 'Surat']
        );

        $response->assertStatus(200);

        $response->assertJson([
            'success' => true,
            'message' => 'Address updated successfully.',
        ]);

        $this->assertDatabaseHas('addresses', [
            'id' => $address->id,
            'city' => 'Surat',
        ]);
    }

    public function test_user_can_delete_address(): void
    {
        $user = User::factory()->create();

        $address = Address::factory()->create([
            'user_id' => $user->id,
        ]);

        $response = $this->actingAs($user)->deleteJson(
            '/api/addresses/' . $address->id
        );

        $response->assertStatus(200);

        $this->assertDatabaseMissing('addresses', [
            'id' => $address->id,
        ]);
    }

    public function test_guest_cannot_view_addresses(): void
    {
        $response = $this->getJson('/api/addresses');

        $response->assertUnauthorized();
    }


    public function test_user_cannot_update_another_users_address(): void
    {
        $user1 = User::factory()->create();
        $user2 = User::factory()->create();

        $address = Address::factory()->create([
            'user_id' => $user2->id,
        ]);

        $response = $this->actingAs($user1)->putJson(
            '/api/addresses/' . $address->id,
            ['city' => 'Surat']
        );

        $response->assertNotFound();

        $this->assertDatabaseHas('addresses', [
            'id' => $address->id,
            'city' => $address->city,
        ]);
    }

    public function test_user_cannot_delete_another_users_address(): void
    {
        $user1 = User::factory()->create();
        $user2 = User::factory()->create();

        $address = Address::factory()->create([
            'user_id' => $user2->id,
        ]);

        $response = $this->actingAs($user1)->deleteJson(
            '/api/addresses/' . $address->id
        );

        $response->assertNotFound();

        $this->assertDatabaseHas('addresses', [
            'id' => $address->id,
        ]);
    }

public function test_first_address_automatically_becomes_default(): void
{
    $user = User::factory()->create();

    $response = $this->actingAs($user)->postJson(
        '/api/addresses',
        $this->addressData()
    );

    $response->assertCreated();

    $this->assertDatabaseHas('addresses', [
        'user_id' => $user->id,
        'is_default' => true,
    ]);
}

public function test_setting_new_default_address_clears_previous_default(): void
{
    $user = User::factory()->create();

    $firstAddress = Address::factory()->create([
        'user_id' => $user->id,
        'is_default' => true,
    ]);

    $secondAddress = Address::factory()->create([
        'user_id' => $user->id,
        'is_default' => false,
    ]);

    $response = $this->actingAs($user)->putJson(
        '/api/addresses/' . $secondAddress->id,
        ['is_default' => true]
    );

    $response->assertOk();

    $this->assertDatabaseHas('addresses', [
        'id' => $firstAddress->id,
        'is_default' => false,
    ]);

    $this->assertDatabaseHas('addresses', [
        'id' => $secondAddress->id,
        'is_default' => true,
    ]);
}

public function test_deleting_default_address_selects_another_default(): void
{
    $user = User::factory()->create();

    $defaultAddress = Address::factory()->create([
        'user_id' => $user->id,
        'is_default' => true,
    ]);

    $otherAddress = Address::factory()->create([
        'user_id' => $user->id,
        'is_default' => false,
    ]);

    $response = $this->actingAs($user)->deleteJson(
        '/api/addresses/' . $defaultAddress->id
    );

    $response->assertOk();

    $this->assertDatabaseMissing('addresses', [
        'id' => $defaultAddress->id,
    ]);

    $this->assertDatabaseHas('addresses', [
        'id' => $otherAddress->id,
        'is_default' => true,
    ]);
}



}
