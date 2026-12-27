import { useEffect, useState } from "react";
import axios from "axios";
import ConfirmDialog from "../../shared/ConfirmDialog";

const API_URL = "http://127.0.0.1:8000/api";

function Cart() {
  const [cartItems, setCartItems] = useState([]);
  const [total, setTotal] = useState("0.00");
  const [loading, setLoading] = useState(true);
  const [updatingItems, setUpdatingItems] = useState([]);
  const [removingItems, setRemovingItems] = useState([]);
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [showRemoveDialog, setShowRemoveDialog] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
    Accept: "application/json",
  });

  const fetchCart = async () => {
    try {
      setError("");

      const response = await axios.get(`${API_URL}/cart`, {
        headers: getHeaders(),
      });

      const data = response.data.data;

      setCartItems(data.items || []);
      setTotal(data.total ?? "0.00");
    } catch (error) {
      console.error("Cart error:", error);

      if (error.response?.status === 401) {
        setError("Please login to view your cart.");
      } else {
        setError(error.response?.data?.message || "Unable to load cart.");
      }
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (itemId, quantity, stock) => {
    if (quantity < 1) return;

    if (quantity > stock) {
      setMessage(`Only ${stock} items are available in stock.`);
      return;
    }

    if (updatingItems.includes(itemId)) return;

    try {
      setMessage("");
      setUpdatingItems((prev) => [...prev, itemId]);

      await axios.put(
        `${API_URL}/cart/items/${itemId}`,
        { quantity },
        { headers: getHeaders() },
      );

      await fetchCart();
      window.dispatchEvent(new Event("cart-updated"));
    } catch (error) {
      console.error(error);

      setMessage(error.response?.data?.message || "Unable to update quantity.");
    } finally {
      setUpdatingItems((prev) => prev.filter((id) => id !== itemId));
    }
  };

  // Open remove confirmation dialog
  const confirmRemoveItem = (itemId) => {
    if (removingItems.includes(itemId)) return;

    setSelectedItemId(itemId);
    setShowRemoveDialog(true);
  };

  // Remove item after confirmation
  const removeItem = async () => {
    if (selectedItemId === null || removingItems.includes(selectedItemId)) {
      return;
    }

    const itemId = selectedItemId;

    try {
      setMessage("");
      setRemovingItems((prev) => [...prev, itemId]);

      await axios.delete(`${API_URL}/cart/items/${itemId}`, {
        headers: getHeaders(),
      });

      setShowRemoveDialog(false);
      setSelectedItemId(null);

      await fetchCart();

      window.dispatchEvent(new Event("cart-updated"));
      setMessage("Product removed from cart.");
    } catch (error) {
      console.error(error);

      setMessage(error.response?.data?.message || "Unable to remove product.");
    } finally {
      setRemovingItems((prev) => prev.filter((id) => id !== itemId));
    }
  };

  const closeRemoveDialog = () => {
    if (removingItems.includes(selectedItemId)) return;

    setShowRemoveDialog(false);
    setSelectedItemId(null);
  };

  useEffect(() => {
    fetchCart();

    const handleCartUpdate = () => {
      fetchCart();
    };

    window.addEventListener("cart-updated", handleCartUpdate);

    return () => {
      window.removeEventListener("cart-updated", handleCartUpdate);
    };
  }, []);

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-violet-200 border-t-violet-700" />
          <p className="text-gray-600">Loading your cart...</p>
        </div>
      </div>
    );
  }

  if (error && !cartItems.length) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4">
        <p className="text-center text-red-600">{error}</p>

        <button
          onClick={fetchCart}
          className="mt-4 rounded-lg bg-violet-700 px-5 py-2 text-white hover:bg-violet-800"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center p-8">
        <div className="text-6xl">🛒</div>

        <h1 className="mt-5 text-3xl font-bold text-gray-800">
          Your Cart is Empty
        </h1>

        <p className="mt-3 text-gray-500">
          Add some products to start shopping.
        </p>

        <a
          href="/products"
          className="mt-6 rounded-lg bg-violet-700 px-6 py-3 text-white hover:bg-violet-800"
        >
          Continue Shopping
        </a>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-violet-600">
            Your Shopping
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            Shopping Cart
          </h1>

          <p className="mt-2 text-gray-500">
            Review your products before checkout.
          </p>
        </div>

        {message && (
          <div className="mb-6 rounded-xl border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800">
            {message}
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {cartItems.map((item) => {
              const product = item.product || {};
              const isUpdating = updatingItems.includes(item.id);
              const isRemoving = removingItems.includes(item.id);
              const stock = Number(product.stock || 0);

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                >
                  <img
                    src={
                      product.image_url ||
                      "https://placehold.co/120x120?text=Product"
                    }
                    alt={product.name || "Product"}
                    className="h-28 w-full rounded-xl bg-gray-100 object-cover sm:w-28"
                  />

                  <div className="min-w-0 flex-1">
                    <h2 className="text-lg font-bold text-gray-900">
                      {product.name || "Product"}
                    </h2>

                    <p className="mt-2 font-bold text-violet-700">
                      ₹{formatPrice(product.price)}
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      Available stock: {stock}
                    </p>

                    <div className="mt-4 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity - 1, stock)
                        }
                        disabled={
                          item.quantity <= 1 || isUpdating || isRemoving
                        }
                        className="h-9 w-9 rounded-lg bg-gray-100 font-bold text-gray-700 hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        -
                      </button>

                      <span className="min-w-6 text-center font-semibold">
                        {item.quantity}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity + 1, stock)
                        }
                        disabled={
                          item.quantity >= stock || isUpdating || isRemoving
                        }
                        className="h-9 w-9 rounded-lg bg-gray-100 font-bold text-gray-700 hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        +
                      </button>

                      {isUpdating && (
                        <span className="text-xs text-gray-500">
                          Updating...
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <p className="font-bold text-gray-900">
                      ₹
                      {formatPrice(
                        Number(product.price || 0) * Number(item.quantity || 0),
                      )}
                    </p>

                    <button
                      type="button"
                      onClick={() => confirmRemoveItem(item.id)}
                      disabled={isRemoving || isUpdating}
                      className="text-sm font-semibold text-red-600 hover:text-red-800 disabled:opacity-50"
                    >
                      {isRemoving ? "Removing..." : "Remove"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="h-fit rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:sticky lg:top-6">
            <h2 className="mb-6 text-xl font-bold text-gray-900">
              Order Summary
            </h2>

            <div className="flex justify-between text-sm text-gray-600">
              <span>Subtotal</span>
              <span className="font-semibold text-gray-900">
                ₹{formatPrice(total)}
              </span>
            </div>

            <p className="mt-2 text-xs text-gray-500">
              Shipping charges are calculated during checkout.
            </p>

            <div className="my-5 border-t border-dashed border-gray-200" />

            <div className="flex justify-between text-lg font-bold">
              <span>Total</span>
              <span className="text-violet-700">₹{formatPrice(total)}</span>
            </div>

            <button
              type="button"
              onClick={() => (window.location.href = "/checkout")}
              className="mt-6 w-full rounded-xl bg-violet-700 p-4 font-semibold text-white transition hover:bg-violet-800"
            >
              Proceed to Checkout →
            </button>

            <a
              href="/products"
              className="mt-4 block text-center text-sm font-medium text-violet-700 hover:underline"
            >
              Continue Shopping
            </a>

            <p className="mt-5 text-center text-xs text-gray-500">
              🔒 Secure checkout
            </p>
          </aside>
        </div>
      </div>

      {/* Shared Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showRemoveDialog}
        title="Remove Product?"
        message="Are you sure you want to remove this product from your cart?"
        confirmText="Yes, Remove"
        cancelText="Keep Product"
        onConfirm={removeItem}
        onClose={closeRemoveDialog}
        loading={
          selectedItemId !== null && removingItems.includes(selectedItemId)
        }
        variant="danger"
      />
    </div>
  );
}

export default Cart;
