import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import useAuth from "./hooks/useAuth";

import Loader from "./components/Loader";

const Products = lazy(() => import("product_app/Products"));
const ProductDetails = lazy(() => import("product_app/ProductDetails"));

const Cart = lazy(() => import("cart_app/Cart"));
const Login = lazy(() => import("auth_app/Login"));
const Register = lazy(() => import("auth_app/Register"));

const Checkout = lazy(() => import("checkout_app/Checkout"));
const Orders = lazy(() => import("checkout_app/Orders"));
const OrderDetails = lazy(() => import("checkout_app/OrderDetails"));
const PaymentHistory = lazy(() => import("checkout_app/PaymentHistory"));
const ReturnRequests = lazy(() => import("checkout_app/ReturnRequests"));

const CustomerDashboard = lazy(() => import("./pages/CustomerDashboard"));

// Home Component
function Home() {
  const { t } = useTranslation();
  const { isLoggedIn } = useAuth();

  if (isLoggedIn) {
    return <CustomerDashboard />;
  }

  return (
    <div className="p-10 text-center">
      <h1 className="text-4xl font-bold text-violet-700">{t("welcome")}</h1>

      <p className="mt-3 text-gray-600">{t("description")}</p>
    </div>
  );
}

// Product Details Route
function ProductDetailsRoute() {
  const { id } = useParams();

  return <ProductDetails id={id} />;
}

// Main App
function App() {
  const { t } = useTranslation();

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <Suspense fallback={<Loader message={t("loading")} />}>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />

            <Route path="/products" element={<Products />} />

            <Route path="/products/:id" element={<ProductDetailsRoute />} />

            <Route path="/login" element={<Login />} />

            <Route path="/register" element={<Register />} />

            {/* Protected Routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="/cart" element={<Cart />} />

              <Route path="/checkout" element={<Checkout />} />

              <Route path="/orders" element={<Orders />} />

              <Route path="/orders/:id" element={<OrderDetails />} />

              <Route path="/payment-history" element={<PaymentHistory />} />

              <Route path="/returns" element={<ReturnRequests />} />
            </Route>
          </Routes>
        </Suspense>
      </div>
    </BrowserRouter>
  );
}

export default App;
