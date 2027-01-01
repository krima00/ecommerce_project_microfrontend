<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\AddressController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\ProductReviewController;
use App\Http\Controllers\Api\ReturnRequestController;
use App\Http\Controllers\Api\Admin\DashboardController;
use App\Http\Controllers\Api\Admin\CustomerController;

// Test API
Route::get('/test', function () {
    return response()->json([
        'success' => true,
        'message' => 'E-commerce API is working!'
    ]);
});


// Public Product APIs
Route::get('/products', [ProductController::class, 'index']);

Route::get('/products/{id}', [ProductController::class, 'show']);

Route::get('/categories', [CategoryController::class, 'index']);


// Public Product Review API
Route::get('/products/{productId}/reviews', [
    ProductReviewController::class,
    'index'
]);


// Public Authentication APIs
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);


// Protected Customer APIs
Route::middleware('auth:sanctum')->group(function () {

    // User API
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    // Logout API
    Route::post('/logout', [AuthController::class, 'logout']);


    // Cart APIs
    Route::post('/cart/items', [CartController::class, 'store']);
    Route::get('/cart', [CartController::class, 'index']);
    Route::put('/cart/items/{itemId}', [CartController::class, 'update']);
    Route::delete('/cart/items/{itemId}', [CartController::class, 'destroy']);


    // Address APIs
    Route::get('/addresses', [AddressController::class, 'index']);
    Route::post('/addresses', [AddressController::class, 'store']);
    Route::put('/addresses/{id}', [AddressController::class, 'update']);
    Route::delete('/addresses/{id}', [AddressController::class, 'destroy']);


    // Customer Order APIs
    Route::post('/orders', [OrderController::class, 'store']);
    Route::get('/orders', [OrderController::class, 'index']);
    Route::get('/orders/{id}', [OrderController::class, 'show']);
    Route::post('/orders/{id}/cancel', [OrderController::class, 'cancel']);


    // Customer Return and Refund APIs
    Route::post('/orders/{order}/return-requests', [
        ReturnRequestController::class,
        'store'
    ]);

    Route::get('/return-requests', [
        ReturnRequestController::class,
        'index'
    ]);

    Route::get('/return-requests/{id}', [
        ReturnRequestController::class,
        'show'
    ]);


    // Payment APIs
    Route::get('/orders/{orderId}/payment', [PaymentController::class, 'show']);

    // Download Payment Receipt (PDF)
    Route::get('/orders/{orderId}/receipt', [
        PaymentController::class,
        'downloadReceipt'
    ]);


    // Customer Product Review APIs
    Route::post('/product-reviews', [
        ProductReviewController::class,
        'store'
    ]);

    Route::put('/product-reviews/{id}', [
        ProductReviewController::class,
        'update'
    ]);

    Route::get(
        '/orders/{orderId}/reviews',
        [ProductReviewController::class, 'orderReviews']
    );

    Route::post(
        '/return-requests/{id}/cancel',
        [ReturnRequestController::class, 'cancel']
    );
});


// Protected Admin APIs
Route::middleware(['auth:sanctum', 'admin'])
    ->prefix('admin')
    ->group(function () {

        // Dashboard API
        Route::get('/dashboard', [DashboardController::class, 'index']);

        Route::get('/sales-report', [
            DashboardController::class,
            'salesReport'
        ]);


        // Admin Orders APIs
        Route::get('/orders', [OrderController::class, 'adminIndex']);
        Route::get('/orders/{id}', [OrderController::class, 'adminShow']);

        Route::put('/orders/{id}/status', [
            OrderController::class,
            'updateStatus'
        ]);

        Route::put('/orders/{orderId}/payment-status', [
            OrderController::class,
            'updatePaymentStatus'
        ]);


        // Admin Product APIs
        Route::get('/products', [ProductController::class, 'adminIndex']);
        Route::post('/products', [ProductController::class, 'store']);
        Route::put('/products/{id}', [ProductController::class, 'update']);

        Route::patch('/products/{id}/status', [
            ProductController::class,
            'toggleStatus'
        ]);

        Route::delete('/products/{id}', [ProductController::class, 'destroy']);


        // Admin Category APIs
        Route::get('/categories', [CategoryController::class, 'adminIndex']);
        Route::post('/categories', [CategoryController::class, 'store']);
        Route::put('/categories/{id}', [CategoryController::class, 'update']);
        Route::delete('/categories/{id}', [CategoryController::class, 'destroy']);


        // Admin Customer APIs
        Route::get('/customers', [CustomerController::class, 'index']);
        Route::get('/customers/{id}', [CustomerController::class, 'show']);


        // Admin Payment APIs
        Route::get('/payments', [PaymentController::class, 'adminIndex']);

        Route::put('/payments/{id}/mark-paid', [
            PaymentController::class,
            'adminMarkPaid'
        ]);


        // Admin Return Management
        Route::get('/return-requests', [
            ReturnRequestController::class,
            'adminIndex'
        ]);

        Route::get('/return-requests/{id}', [
            ReturnRequestController::class,
            'adminShow'
        ]);

        Route::post('/return-requests/{id}/approve', [
            ReturnRequestController::class,
            'approve'
        ]);

        Route::post('/return-requests/{id}/reject', [
            ReturnRequestController::class,
            'reject'
        ]);

        Route::post(
            '/return-requests/{id}/received',
            [ReturnRequestController::class, 'markReceived']
        );

        Route::post(
            '/return-requests/{id}/process-refund',
            [ReturnRequestController::class, 'processRefund']
        );
    });
