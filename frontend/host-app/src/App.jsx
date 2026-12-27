import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

const Products = lazy(() => import("product_app/Products"));
const Cart = lazy(() => import("cart_app/Cart"));
const Login = lazy(() => import("auth_app/Login"));
const Register = lazy(() => import("auth_app/Register"));

const Checkout = lazy(() => import("checkout_app/Checkout"));
const Orders = lazy(() => import("checkout_app/Orders"));
const OrderDetails = lazy(() => import("checkout_app/OrderDetails"));
const PaymentHistory = lazy(() => import("checkout_app/PaymentHistory"));

function Home() {
  return (
    <div className="p-10 text-center">
      <h1 className="text-4xl font-bold text-violet-700">
        Welcome to Our Store
      </h1>

      <p className="mt-3 text-gray-600">
        Discover products and enjoy shopping.
      </p>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <Suspense
          fallback={<p className="p-10 text-center">Loading application...</p>}
        >
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<Products />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Protected Routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<Checkout />} />

              {/* Order Pages */}
              <Route path="/orders" element={<Orders />} />
              <Route path="/orders/:id" element={<OrderDetails />} />

              {/* Payment Page */}
              <Route path="/payment-history" element={<PaymentHistory />} />
            </Route>
          </Routes>
        </Suspense>
      </div>
    </BrowserRouter>
  );
}

export default App;
