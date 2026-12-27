import { useEffect, useState } from "react";
import axios from "axios";
import ConfirmDialog from "../../shared/ConfirmDialog";

const API_URL = "http://127.0.0.1:8000/api";

const initialForm = {
  full_name: "",
  phone: "",
  address_line1: "",
  address_line2: "",
  city: "",
  state: "",
  postal_code: "",
  country: "India",
};

function Checkout() {
  const [addresses, setAddresses] = useState([]);
  const [cartItems, setCartItems] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showOrderDialog, setShowOrderDialog] = useState(false);

  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);

  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState({});
  const [order, setOrder] = useState(null);
  const [form, setForm] = useState(initialForm);

  const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
    Accept: "application/json",
  });

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const getApiErrors = (error) => {
    const backendErrors = error.response?.data?.errors || {};
    const formattedErrors = {};

    Object.entries(backendErrors).forEach(([field, messages]) => {
      formattedErrors[field] = Array.isArray(messages) ? messages[0] : messages;
    });

    return formattedErrors;
  };

  // Fetch addresses and cart
  const fetchCheckoutData = async () => {
    try {
      setMessage("");

      const [addressResponse, cartResponse] = await Promise.all([
        axios.get(`${API_URL}/addresses`, {
          headers: getHeaders(),
        }),
        axios.get(`${API_URL}/cart`, {
          headers: getHeaders(),
        }),
      ]);

      const addressData = addressResponse.data.data || [];
      const items = cartResponse.data.data.items || [];

      setAddresses(addressData);
      setCartItems(items);

      // Keep the selected address if it still exists.
      setSelectedAddress((current) => {
        const existingAddress = addressData.find(
          (address) => address.id === current,
        );

        if (existingAddress) {
          return existingAddress.id;
        }

        const defaultAddress = addressData.find(
          (address) => address.is_default,
        );

        return defaultAddress?.id || addressData[0]?.id || null;
      });
    } catch (error) {
      console.error(error);

      setMessage(
        error.response?.data?.message || "Unable to load checkout details.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCheckoutData();

    const handleCartUpdate = () => {
      fetchCheckoutData();
    };

    window.addEventListener("cart-updated", handleCartUpdate);

    return () => {
      window.removeEventListener("cart-updated", handleCartUpdate);
    };
  }, []);

  // Address form input handling
  const handleChange = (e) => {
    const { name, value } = e.target;
    let updatedValue = value;

    if (name === "phone") {
      updatedValue = value.replace(/\D/g, "").slice(0, 10);
    }

    if (name === "postal_code") {
      updatedValue = value.replace(/\D/g, "").slice(0, 6);
    }

    setForm((previous) => ({
      ...previous,
      [name]: updatedValue,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: undefined,
    }));
  };

  // Address validation
  const validateAddress = () => {
    const newErrors = {};
    const nameRegex = /^[a-zA-Z\s]+$/;

    if (!form.full_name.trim()) {
      newErrors.full_name = "Full name is required.";
    } else if (!nameRegex.test(form.full_name.trim())) {
      newErrors.full_name = "Name should contain only letters.";
    }

    if (!/^\d{10}$/.test(form.phone)) {
      newErrors.phone = "Phone number must contain exactly 10 digits.";
    }

    if (!form.address_line1.trim()) {
      newErrors.address_line1 = "Address Line 1 is required.";
    }

    if (!form.address_line2.trim()) {
      newErrors.address_line2 = "Address Line 2 is required.";
    }

    if (!form.city.trim()) {
      newErrors.city = "City is required.";
    } else if (!nameRegex.test(form.city.trim())) {
      newErrors.city = "City should contain only letters.";
    }

    if (!form.state.trim()) {
      newErrors.state = "State is required.";
    } else if (!nameRegex.test(form.state.trim())) {
      newErrors.state = "State should contain only letters.";
    }

    if (!/^\d{6}$/.test(form.postal_code)) {
      newErrors.postal_code = "Postal code must contain exactly 6 digits.";
    }

    if (!form.country.trim()) {
      newErrors.country = "Country is required.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // Add address
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!validateAddress()) return;

    try {
      setSavingAddress(true);

      const addressData = Object.fromEntries(
        Object.entries(form).map(([key, value]) => [key, value.trim()]),
      );

      const response = await axios.post(`${API_URL}/addresses`, addressData, {
        headers: getHeaders(),
      });

      const responseData = response.data.data;
      const createdAddress = responseData?.address || responseData;

      setMessage("Address added successfully.");
      setErrors({});
      setShowForm(false);
      setForm(initialForm);

      await fetchCheckoutData();

      // Select newly created address if API returns its ID.
      if (createdAddress?.id) {
        setSelectedAddress(createdAddress.id);
      }
    } catch (error) {
      console.error(error);

      setMessage(error.response?.data?.message || "Unable to save address.");

      setErrors(getApiErrors(error));
    } finally {
      setSavingAddress(false);
    }
  };

  const fieldError = (field) =>
    errors[field] ? (
      <p className="mt-1 text-sm text-red-600">{errors[field]}</p>
    ) : null;

  // Order totals
  const subtotal = cartItems.reduce((total, item) => {
    return (
      total + Number(item.product?.price || 0) * Number(item.quantity || 0)
    );
  }, 0);

  const shipping = cartItems.length > 0 ? 50 : 0;
  const total = subtotal + shipping;

  // Open order confirmation dialog
  const handlePlaceOrder = () => {
    if (!selectedAddress) {
      setMessage("Please select a delivery address.");
      return;
    }

    if (cartItems.length === 0) {
      setMessage("Your cart is empty.");
      return;
    }

    if (placingOrder || showForm) return;

    setMessage("");
    setErrors({});
    setShowOrderDialog(true);
  };

  // Place order after confirmation
  const confirmPlaceOrder = async () => {
    if (placingOrder) return;

    try {
      setPlacingOrder(true);
      setMessage("");
      setErrors({});

      const response = await axios.post(
        `${API_URL}/orders`,
        { address_id: selectedAddress },
        { headers: getHeaders() },
      );

      setOrder(response.data.data);
      setCartItems([]);
      setShowOrderDialog(false);

      window.dispatchEvent(new Event("cart-updated"));
    } catch (error) {
      console.error(error);

      setMessage(error.response?.data?.message || "Unable to place order.");

      setErrors(getApiErrors(error));
    } finally {
      setPlacingOrder(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-violet-500 focus:bg-white focus:ring-2 focus:ring-violet-100";

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-violet-200 border-t-violet-700" />
          <p className="font-medium text-gray-600">
            Preparing your checkout...
          </p>
        </div>
      </div>
    );
  }

  // Order confirmation
  if (order) {
    return (
      <div className="flex min-h-[75vh] items-center justify-center bg-gray-50 px-4 py-12">
        <div className="w-full max-w-xl rounded-3xl bg-white p-8 text-center shadow-lg sm:p-12">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-4xl text-green-600">
            ✓
          </div>

          <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-green-600">
            Order Confirmed
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            Thank you for your order!
          </h1>

          <p className="mt-3 text-gray-500">
            Your order has been successfully placed.
          </p>

          <div className="mt-8 space-y-4 rounded-2xl border border-gray-200 bg-gray-50 p-6 text-left">
            <div className="flex justify-between gap-4">
              <span className="text-gray-500">Order Number</span>
              <span className="font-semibold text-gray-900">
                {order.order_number}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-gray-500">Total Amount</span>
              <span className="font-bold text-violet-700">
                ₹{formatPrice(order.total_amount)}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-gray-500">Payment Method</span>
              <span className="font-medium">Cash on Delivery</span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-gray-500">Payment Status</span>
              <span className="font-semibold capitalize text-yellow-700">
                {order.payment?.payment_status || "Pending"}
              </span>
            </div>
          </div>

          <a
            href="/orders"
            className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-violet-700 px-6 py-4 font-semibold text-white hover:bg-violet-800"
          >
            View My Orders
          </a>

          <a
            href="/products"
            className="mt-4 inline-block text-sm font-medium text-violet-700 hover:underline"
          >
            Continue Shopping
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-violet-600">
            Almost There
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900 sm:text-4xl">
            Complete Your Order
          </h1>

          <p className="mt-2 text-gray-500">
            Review your delivery details and place your order.
          </p>
        </div>

        <div className="mb-8 flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-700 text-sm font-bold text-white">
            1
          </div>
          <span className="text-sm font-semibold text-violet-700">
            Delivery
          </span>

          <div className="h-px flex-1 bg-gray-200" />

          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-sm font-bold text-violet-700">
            2
          </div>
          <span className="text-sm font-semibold text-gray-500">Payment</span>

          <div className="h-px flex-1 bg-gray-200" />

          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-500">
            3
          </div>
          <span className="text-sm font-semibold text-gray-500">
            Confirmation
          </span>
        </div>

        {message && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {message}
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
          <div className="space-y-7 lg:col-span-2">
            {/* Delivery Address */}
            <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-violet-600">STEP 01</p>
                  <h2 className="mt-1 text-xl font-bold text-gray-900">
                    Delivery Address
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Where should we deliver your order?
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowForm((previous) => !previous);
                    setMessage("");
                    setErrors({});
                  }}
                  className="rounded-xl border border-violet-200 px-4 py-2.5 text-sm font-semibold text-violet-700 hover:bg-violet-50"
                >
                  {showForm ? "Cancel" : "+ Add New Address"}
                </button>
              </div>

              {addresses.length === 0 && !showForm && (
                <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center">
                  <p className="font-medium text-gray-700">
                    No delivery address found.
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    Please add an address to continue.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {addresses.map((address) => {
                  const isSelected = selectedAddress === address.id;

                  return (
                    <label
                      key={address.id}
                      className={`relative cursor-pointer rounded-xl border-2 p-5 transition ${
                        isSelected
                          ? "border-violet-600 bg-violet-50/50"
                          : "border-gray-200 hover:border-violet-300"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="address"
                          checked={isSelected}
                          onChange={() => setSelectedAddress(address.id)}
                          className="mt-1 h-4 w-4 accent-violet-700"
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-gray-900">
                              {address.full_name}
                            </h3>

                            {address.is_default && (
                              <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700">
                                Default
                              </span>
                            )}
                          </div>

                          <p className="mt-3 text-sm leading-6 text-gray-600">
                            {address.address_line1}
                            {address.address_line2 && (
                              <> , {address.address_line2}</>
                            )}
                            <br />
                            {address.city}, {address.state}
                            <br />
                            {address.postal_code}, {address.country}
                          </p>

                          <p className="mt-3 text-sm font-medium text-gray-700">
                            Phone: {address.phone}
                          </p>
                        </div>
                      </div>

                      {isSelected && (
                        <div className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-violet-700 text-xs text-white">
                          ✓
                        </div>
                      )}
                    </label>
                  );
                })}
              </div>

              {/* Address Form */}
              {showForm && (
                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="mt-7 rounded-2xl border border-gray-200 bg-gray-50 p-5 sm:p-6"
                >
                  <h3 className="mb-5 text-lg font-bold text-gray-900">
                    Add New Delivery Address
                  </h3>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        name="full_name"
                        value={form.full_name}
                        onChange={handleChange}
                        placeholder="Enter full name"
                        className={inputClass}
                      />
                      {fieldError("full_name")}
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        value={form.phone}
                        onChange={handleChange}
                        placeholder="10 digit phone number"
                        maxLength={10}
                        inputMode="numeric"
                        className={inputClass}
                      />
                      {fieldError("phone")}
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        Address Line 1 *
                      </label>
                      <input
                        type="text"
                        name="address_line1"
                        value={form.address_line1}
                        onChange={handleChange}
                        placeholder="House number, street, area"
                        className={inputClass}
                      />
                      {fieldError("address_line1")}
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        Address Line 2 *
                      </label>
                      <input
                        type="text"
                        name="address_line2"
                        value={form.address_line2}
                        onChange={handleChange}
                        placeholder="Landmark, apartment, area"
                        className={inputClass}
                      />
                      {fieldError("address_line2")}
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        City *
                      </label>
                      <input
                        type="text"
                        name="city"
                        value={form.city}
                        onChange={handleChange}
                        placeholder="City"
                        className={inputClass}
                      />
                      {fieldError("city")}
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        State *
                      </label>
                      <input
                        type="text"
                        name="state"
                        value={form.state}
                        onChange={handleChange}
                        placeholder="State"
                        className={inputClass}
                      />
                      {fieldError("state")}
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        Postal Code *
                      </label>
                      <input
                        type="text"
                        name="postal_code"
                        value={form.postal_code}
                        onChange={handleChange}
                        placeholder="6 digit PIN code"
                        maxLength={6}
                        inputMode="numeric"
                        className={inputClass}
                      />
                      {fieldError("postal_code")}
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        Country *
                      </label>
                      <input
                        type="text"
                        name="country"
                        value={form.country}
                        onChange={handleChange}
                        placeholder="Country"
                        className={inputClass}
                      />
                      {fieldError("country")}
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={savingAddress}
                      className="rounded-xl bg-violet-700 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
                    >
                      {savingAddress ? "Saving Address..." : "Save Address"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowForm(false);
                        setErrors({});
                        setForm(initialForm);
                      }}
                      className="rounded-xl border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </section>

            {/* Payment Method */}
            <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-medium text-violet-600">STEP 02</p>

              <h2 className="mt-1 text-xl font-bold text-gray-900">
                Payment Method
              </h2>

              <div className="mt-5 flex items-center gap-4 rounded-xl border-2 border-violet-600 bg-violet-50 p-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-2xl">
                  💵
                </div>

                <div className="flex-1">
                  <h3 className="font-bold text-gray-900">Cash on Delivery</h3>
                  <p className="mt-1 text-sm text-gray-600">
                    Pay when your order arrives at your doorstep.
                  </p>
                </div>

                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-700 text-xs text-white">
                  ✓
                </div>
              </div>

              <p className="mt-3 text-xs text-gray-500">
                Currently, Cash on Delivery is the available payment method.
              </p>
            </section>
          </div>

          {/* Order Summary */}
          <aside className="lg:sticky lg:top-6">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="mb-6">
                <p className="text-sm font-medium text-violet-600">
                  FINAL STEP
                </p>
                <h2 className="mt-1 text-xl font-bold text-gray-900">
                  Order Summary
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {cartItems.length} product(s) in your cart
                </p>
              </div>

              <div className="max-h-80 space-y-4 overflow-y-auto">
                {cartItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-3 border-b border-gray-100 pb-4"
                  >
                    <img
                      src={
                        item.product?.image_url ||
                        "https://placehold.co/100x100?text=Product"
                      }
                      alt={item.product?.name || "Product"}
                      className="h-16 w-16 rounded-xl bg-gray-100 object-cover"
                    />

                    <div className="min-w-0 flex-1">
                      <h3 className="line-clamp-2 text-sm font-semibold text-gray-800">
                        {item.product?.name}
                      </h3>

                      <p className="mt-1 text-xs text-gray-500">
                        Quantity: {item.quantity}
                      </p>

                      <p className="mt-1 text-sm font-bold text-violet-700">
                        ₹
                        {formatPrice(
                          Number(item.product?.price || 0) *
                            Number(item.quantity || 0),
                        )}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 space-y-4">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Subtotal</span>
                  <span className="font-medium text-gray-900">
                    ₹{formatPrice(subtotal)}
                  </span>
                </div>

                <div className="flex justify-between text-sm text-gray-600">
                  <span>Shipping</span>
                  <span className="font-medium text-gray-900">
                    ₹{formatPrice(shipping)}
                  </span>
                </div>

                <div className="flex justify-between border-t border-dashed border-gray-300 pt-4">
                  <span className="text-base font-bold text-gray-900">
                    Total Amount
                  </span>
                  <span className="text-xl font-bold text-violet-700">
                    ₹{formatPrice(total)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handlePlaceOrder}
                disabled={
                  placingOrder ||
                  !selectedAddress ||
                  cartItems.length === 0 ||
                  showForm
                }
                className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-4 font-bold text-white shadow-md shadow-violet-200 transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-gray-400 disabled:shadow-none"
              >
                {placingOrder ? "Placing Your Order..." : "Place Order →"}
              </button>

              {showForm && (
                <p className="mt-3 text-center text-xs text-orange-600">
                  Save or cancel your new address form before placing order.
                </p>
              )}

              <div className="mt-5 flex items-center justify-center gap-2 text-xs text-gray-500">
                <span>🔒</span>
                <span>Your order information is securely submitted.</span>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-4">
              <p className="text-sm font-semibold text-green-800">
                ✓ Easy and convenient checkout
              </p>
              <p className="mt-1 text-xs text-green-700">
                Pay safely when your order is delivered.
              </p>
            </div>
          </aside>
        </div>
      </div>

      {/* Order Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showOrderDialog}
        title="Confirm Your Order?"
        message={`Are you sure you want to place this order for ₹${formatPrice(total)} with Cash on Delivery?`}
        confirmText="Confirm Order"
        cancelText="Review Order"
        onConfirm={confirmPlaceOrder}
        onClose={() => setShowOrderDialog(false)}
        loading={placingOrder}
        variant="primary"
      />
    </div>
  );
}

export default Checkout;
