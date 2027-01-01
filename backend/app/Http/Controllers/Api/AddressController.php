<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreAddressRequest;
use App\Http\Requests\UpdateAddressRequest;
use App\Http\Resources\AddressResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AddressController extends Controller
{
    // Fetch all addresses for current user
    public function index(Request $request)
    {
        $addresses = $request->user()
            ->addresses()
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Addresses retrieved successfully.',
            'data' => AddressResource::collection($addresses),
        ]);
    }

    // Add a new address
    public function store(StoreAddressRequest $request)
    {
        $validated = $request->validated();

        $user = $request->user();

        $address = DB::transaction(function () use ($user, $validated) {

            $user->newQuery()
                ->whereKey($user->id)
                ->lockForUpdate()
                ->firstOrFail();

            $hasAddress = $user->addresses()->exists();

            $isDefault = $validated['is_default'] ?? false;

            // First address automatically becomes default
            if (!$hasAddress) {
                $isDefault = true;
            }

            // Clear previous default address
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
            'data' => new AddressResource($address),
        ], 201);
    }

    // Update an existing address
    public function update(UpdateAddressRequest $request, int $id)
    {
        $validated = $request->validated();

        $user = $request->user();

        $address = DB::transaction(function () use ($user, $id, $validated) {

            $user->newQuery()
                ->whereKey($user->id)
                ->lockForUpdate()
                ->firstOrFail();

            // Only find addresses belonging to this user
            $address = $user->addresses()
                ->whereKey($id)
                ->lockForUpdate()
                ->firstOrFail();

            // Handle default address changes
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

            $address->update($validated);

            return $address->fresh();
        });

        return response()->json([
            'success' => true,
            'message' => 'Address updated successfully.',
            'data' => new AddressResource($address),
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

            // If deleted address was default, choose another one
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