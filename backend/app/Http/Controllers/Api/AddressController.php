<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AddressController extends Controller
{
    //fetch all address for curent user
    public function index(Request $request)
    {
        $addresses = $request->user()
            ->addresses()
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Addresses retrieved successfully.',
            'data' => $addresses,
        ]);
    }

    // Add a new address
    public function store(Request $request)
    {
        $validated = $request->validate([
            'full_name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:20'],
            'address_line1' => ['required', 'string', 'max:255'],
            'address_line2' => ['nullable', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:100'],
            'state' => ['required', 'string', 'max:100'],
            'postal_code' => ['required', 'string', 'max:20'],
            'country' => ['required', 'string', 'max:100'],
            'is_default' => ['sometimes', 'boolean'],
        ]);

        $user = $request->user();

        $address = DB::transaction(function () use ($user, $validated) {

            $user->newQuery()
                ->whereKey($user->id)
                ->lockForUpdate()
                ->firstOrFail();

            $hasAddress = $user->addresses()->exists();

            $isDefault = $validated['is_default'] ?? false;

            // First address automatically becomes the default.
            if (!$hasAddress) {
                $isDefault = true;
            }

            // Clear the previous default address as false 
            if ($isDefault) {
                $user->addresses()->update([
                    'is_default' => false,
                ]);
            }

            $validated['is_default'] = $isDefault;

            return $user->addresses()->create($validated);
        });

        return response()->json([
            'success' => true,
            'message' => 'Address added successfully.',
            'data' => $address,
        ], 201);
    }

    // Update an existing address
    public function update(Request $request, int $id)
    {
        $validated = $request->validate([
            'full_name' => ['sometimes', 'required', 'string', 'max:255'],
            'phone' => ['sometimes', 'required', 'string', 'max:20'],
            'address_line1' => ['sometimes', 'required', 'string', 'max:255'],
            'address_line2' => ['sometimes', 'nullable', 'string', 'max:255'],
            'city' => ['sometimes', 'required', 'string', 'max:100'],
            'state' => ['sometimes', 'required', 'string', 'max:100'],
            'postal_code' => ['sometimes', 'required', 'string', 'max:20'],
            'country' => ['sometimes', 'required', 'string', 'max:100'],
            'is_default' => ['sometimes', 'boolean'],
        ]);

        $user = $request->user();

        $address = DB::transaction(function () use ($user, $id, $validated) {

            $user->newQuery()
                ->whereKey($user->id)
                ->lockForUpdate()
                ->firstOrFail();

            // Only find addresses belonging to this user.
            $address = $user->addresses()
                ->whereKey($id)
                ->lockForUpdate()
                ->firstOrFail();


            //if user is set to default address set to true and make other 's address to be false 
            if (array_key_exists('is_default', $validated)) {

                if ($validated['is_default']) {

                    $user->addresses()->update([
                        'is_default' => false,
                    ]);
                } elseif ($address->is_default) {

                    $newDefault = $user->addresses()
                        ->where('id', '!=', $address->id)
                        ->latest()
                        ->first();

                    if ($newDefault) {
                        $newDefault->update([
                            'is_default' => true,
                        ]);
                    } else {

                        $validated['is_default'] = true;
                    }
                }
            }
            //saves changes
            $address->update($validated);

            return $address->fresh();
        });

        return response()->json([
            'success' => true,
            'message' => 'Address updated successfully.',
            'data' => $address,
        ]);
    }

    // Delete an existing address
    public function destroy(Request $request, int $id)
    {
        $user = $request->user();

        DB::transaction(function () use ($user, $id) {

            $user->newQuery()
                ->whereKey($user->id)
                ->lockForUpdate()
                ->firstOrFail();

            $address = $user->addresses()
                ->whereKey($id)
                ->lockForUpdate()
                ->firstOrFail();

            $wasDefault = $address->is_default;

            $address->delete();

            // If the deleted address was default, choose another one.
            if ($wasDefault) {
                $newDefault = $user->addresses()
                    ->latest()
                    ->first();

                if ($newDefault) {
                    $newDefault->update([
                        'is_default' => true,
                    ]);
                }
            }
        });

        return response()->json([
            'success' => true,
            'message' => 'Address deleted successfully.',
        ]);
    }
}