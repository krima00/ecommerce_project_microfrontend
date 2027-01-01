import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  getAddresses,
  getCheckoutCart,
  addAddress,
  placeOrder,
} from "./api/checkoutApi";

import { getApiErrorMessage, getValidationErrors } from "./utils/apiError";
import ConfirmDialog from "../../shared/ConfirmDialog";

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
  const { t } = useTranslation();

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

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  // Fetch addresses and cart
  const fetchCheckoutData = async () => {
    try {
      setMessage("");

      const [addressResponse, cartResponse] = await Promise.all([
        getAddresses(),
        getCheckoutCart(),
      ]);

      const addressData = addressResponse.data || [];
      const items = cartResponse.data?.items || [];

      setAddresses(addressData);
      setCartItems(items);

      setSelectedAddress((current) => {
        const existingAddress = addressData.find(
          (address) => Number(address.id) === Number(current),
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
      setMessage(getApiErrorMessage(error, t("checkoutErrors.load")));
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

  // Handle address form inputs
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

    setMessage("");
  };

  // Validate address form
  const validateAddress = () => {
    const newErrors = {};

    const nameRegex = /^[\p{L}\s.'-]+$/u;
    const phoneRegex = /^[6-9]\d{9}$/;
    const postalRegex = /^\d{6}$/;

    const fullName = form.full_name.trim();
    const addressLine1 = form.address_line1.trim();
    const addressLine2 = form.address_line2.trim();
    const city = form.city.trim();
    const state = form.state.trim();
    const country = form.country.trim();

    // Full name
    if (!fullName) {
      newErrors.full_name = t(
        "checkoutErrors.fullNameRequired",
        "Full name is required.",
      );
    } else if (fullName.length < 2 || fullName.length > 100) {
      newErrors.full_name = "Name must be between 2 and 100 characters.";
    } else if (!nameRegex.test(fullName)) {
      newErrors.full_name = t(
        "checkoutErrors.nameLetters",
        "Name can contain only letters and spaces.",
      );
    }

    // Indian mobile number
    if (!phoneRegex.test(form.phone)) {
      newErrors.phone = t(
        "checkoutErrors.phone",
        "Enter a valid 10-digit Indian mobile number starting with 6-9.",
      );
    }

    // Address Line 1
    if (!addressLine1) {
      newErrors.address_line1 = t(
        "checkoutErrors.addressLine1",
        "Address is required.",
      );
    } else if (addressLine1.length < 5 || addressLine1.length > 255) {
      newErrors.address_line1 = "Address must be between 5 and 255 characters.";
    }

    // Address Line 2 is optional
    if (addressLine2.length > 255) {
      newErrors.address_line2 = "Address Line 2 cannot exceed 255 characters.";
    }

    // City
    if (!city) {
      newErrors.city = t("checkoutErrors.cityRequired", "City is required.");
    } else if (!nameRegex.test(city)) {
      newErrors.city = t(
        "checkoutErrors.cityLetters",
        "Enter a valid city name.",
      );
    }

    // State
    if (!state) {
      newErrors.state = t("checkoutErrors.stateRequired", "State is required.");
    } else if (!nameRegex.test(state)) {
      newErrors.state = t(
        "checkoutErrors.stateLetters",
        "Enter a valid state name.",
      );
    }

    // PIN code
    if (!postalRegex.test(form.postal_code)) {
      newErrors.postal_code = t(
        "checkoutErrors.postalCode",
        "Enter a valid 6-digit PIN code.",
      );
    }

    // Country
    if (!country) {
      newErrors.country = t("checkoutErrors.country", "Country is required.");
    } else if (!nameRegex.test(country)) {
      newErrors.country = "Enter a valid country name.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // Add address
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (savingAddress) return;

    setMessage("");

    if (!validateAddress()) return;

    try {
      setSavingAddress(true);

      const addressData = Object.fromEntries(
        Object.entries(form).map(([key, value]) => [key, value.trim()]),
      );

      const response = await addAddress(addressData);

      const responseData = response.data.data;
      const createdAddress = responseData?.address || responseData;

      setMessage(t("checkoutMessages.addressAdded"));
      setErrors({});
      setShowForm(false);
      setForm(initialForm);

      await fetchCheckoutData();

      if (createdAddress?.id) {
        setSelectedAddress(createdAddress.id);
      }
    } catch (error) {
      console.error(error);

      setMessage(getApiErrorMessage(error, t("checkoutErrors.save")));

      setErrors(getValidationErrors(error));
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
    if (placingOrder) return;

    if (!selectedAddress) {
      setMessage(t("checkoutErrors.selectAddress"));
      return;
    }

    if (cartItems.length === 0) {
      setMessage(t("checkoutErrors.emptyCart"));
      return;
    }

    if (showForm) return;

    setMessage("");
    setErrors({});
    setShowOrderDialog(true);
  };

  // Place order after confirmation
  const confirmPlaceOrder = async () => {
  if (placingOrder) return;

  if (!selectedAddress || cartItems.length === 0) {
    setShowOrderDialog(false);
    setMessage(
      !selectedAddress
        ? t("checkoutErrors.selectAddress")
        : t("checkoutErrors.emptyCart"),
    );
    return;
  }

  try {
    setPlacingOrder(true);
    setMessage("");
    setErrors({});

    const response = await placeOrder(selectedAddress);

    console.log("Place Order Response:", response);

    const orderData =
      response?.data?.order ||
      response?.data ||
      response?.order ||
      response;

    if (!orderData?.id) {
      throw new Error("Order was placed, but order details were not returned.");
    }

    setOrder(orderData);
    setCartItems([]);
    setShowOrderDialog(false);

    window.dispatchEvent(new Event("cart-updated"));
  } catch (error) {
    console.error(error);

    setMessage(
      getApiErrorMessage(error, t("checkoutErrors.placeOrder")),
    );

    setErrors(getValidationErrors(error));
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
            {t("checkoutPage.loading")}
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
            {t("checkoutPage.orderConfirmed")}
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            {t("checkoutPage.thankYou")}
          </h1>

          <p className="mt-3 text-gray-500">{t("checkoutPage.orderSuccess")}</p>

          <div className="mt-8 space-y-4 rounded-2xl border border-gray-200 bg-gray-50 p-6 text-left">
            <div className="flex justify-between gap-4">
              <span className="text-gray-500">
                {t("checkoutPage.orderNumber")}
              </span>
              <span className="font-semibold text-gray-900">
                {order.order_number}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-gray-500">
                {t("checkoutPage.totalAmount")}
              </span>
              <span className="font-bold text-violet-700">
                ₹{formatPrice(order.total_amount)}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-gray-500">
                {t("checkoutPage.paymentMethod")}
              </span>
              <span className="font-medium">{t("checkoutPage.cod")}</span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-gray-500">
                {t("checkoutPage.paymentStatus")}
              </span>
              <span className="font-semibold capitalize text-yellow-700">
                {order.payment?.payment_status || "Pending"}
              </span>
            </div>
          </div>

          <a
            href="/orders"
            className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-violet-700 px-6 py-4 font-semibold text-white hover:bg-violet-800"
          >
            {t("checkoutPage.viewOrders")}
          </a>

          <a
            href="/products"
            className="mt-4 inline-block text-sm font-medium text-violet-700 hover:underline"
          >
            {t("checkoutPage.continueShopping")}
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
            {t("checkoutPage.almostThere")}
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900 sm:text-4xl">
            {t("checkoutPage.title")}
          </h1>

          <p className="mt-2 text-gray-500">
            {t(
              "checkoutPage.description",
              "Review your delivery details and place your order.",
            )}
          </p>
        </div>

        {/* Checkout Steps */}
        <div className="mb-8 flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-700 text-sm font-bold text-white">
            1
          </div>
          <span className="text-sm font-semibold text-violet-700">
            {t("checkoutPage.stepDelivery")}
          </span>

          <div className="h-px flex-1 bg-gray-200" />

          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-sm font-bold text-violet-700">
            2
          </div>
          <span className="text-sm font-semibold text-gray-500">
            {t("checkoutPage.stepPayment")}
          </span>

          <div className="h-px flex-1 bg-gray-200" />

          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-500">
            3
          </div>
          <span className="text-sm font-semibold text-gray-500">
            {t("checkoutPage.stepConfirmation")}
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
                    {t("checkoutPage.deliveryAddress")}
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    {t(
                      "checkoutPage.deliveryDescription",
                      "Where should we deliver your order?",
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={savingAddress || placingOrder}
                  onClick={() => {
                    setShowForm((previous) => !previous);
                    setMessage("");
                    setErrors({});
                  }}
                  className="rounded-xl border border-violet-200 px-4 py-2.5 text-sm font-semibold text-violet-700 hover:bg-violet-50 disabled:opacity-50"
                >
                  {showForm
                    ? t("common.cancel")
                    : `+ ${t("checkoutPage.addAddress")}`}
                </button>
              </div>

              {addresses.length === 0 && !showForm && (
                <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center">
                  <p className="font-medium text-gray-700">
                    {t("checkoutPage.noAddress")}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    {t("checkoutPage.addAddressMessage")}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {addresses.map((address) => {
                  const isSelected =
                    Number(selectedAddress) === Number(address.id);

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
                                {t("checkoutPage.default")}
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
                            {t("checkoutPage.phoneLabel")} {address.phone}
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
                    {t("checkoutPage.newAddress")}
                  </h3>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        {t("checkoutPage.fullName")} *
                      </label>
                      <input
                        type="text"
                        name="full_name"
                        value={form.full_name}
                        onChange={handleChange}
                        maxLength={100}
                        placeholder={t(
                          "checkoutPage.enterFullName",
                          "Enter full name",
                        )}
                        className={inputClass}
                      />
                      {fieldError("full_name")}
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        {t("checkoutPage.phone")} *
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        value={form.phone}
                        onChange={handleChange}
                        placeholder={t(
                          "checkoutPage.phonePlaceholder",
                          "10 digit phone number",
                        )}
                        maxLength={10}
                        inputMode="numeric"
                        className={inputClass}
                      />
                      {fieldError("phone")}
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        {t("checkoutPage.addressLine1")} *
                      </label>
                      <input
                        type="text"
                        name="address_line1"
                        value={form.address_line1}
                        onChange={handleChange}
                        maxLength={255}
                        placeholder={t(
                          "checkoutPage.addressLine1Placeholder",
                          "House number, street, area",
                        )}
                        className={inputClass}
                      />
                      {fieldError("address_line1")}
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        {t("checkoutPage.addressLine2")} (Optional)
                      </label>
                      <input
                        type="text"
                        name="address_line2"
                        value={form.address_line2}
                        onChange={handleChange}
                        maxLength={255}
                        placeholder={t(
                          "checkoutPage.addressLine2Placeholder",
                          "Landmark, apartment, area",
                        )}
                        className={inputClass}
                      />
                      {fieldError("address_line2")}
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        {t("checkoutPage.city")} *
                      </label>
                      <input
                        type="text"
                        name="city"
                        value={form.city}
                        onChange={handleChange}
                        maxLength={100}
                        placeholder={t("checkoutPage.cityPlaceholder", "City")}
                        className={inputClass}
                      />
                      {fieldError("city")}
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        {t("checkoutPage.state")} *
                      </label>
                      <input
                        type="text"
                        name="state"
                        value={form.state}
                        onChange={handleChange}
                        maxLength={100}
                        placeholder={t(
                          "checkoutPage.statePlaceholder",
                          "State",
                        )}
                        className={inputClass}
                      />
                      {fieldError("state")}
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        {t("checkoutPage.postalCode")} *
                      </label>
                      <input
                        type="text"
                        name="postal_code"
                        value={form.postal_code}
                        onChange={handleChange}
                        placeholder={t(
                          "checkoutPage.postalPlaceholder",
                          "6 digit PIN code",
                        )}
                        maxLength={6}
                        inputMode="numeric"
                        className={inputClass}
                      />
                      {fieldError("postal_code")}
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        {t("checkoutPage.country")} *
                      </label>
                      <input
                        type="text"
                        name="country"
                        value={form.country}
                        onChange={handleChange}
                        maxLength={100}
                        placeholder={t(
                          "checkoutPage.countryPlaceholder",
                          "Country",
                        )}
                        className={inputClass}
                      />
                      {fieldError("country")}
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={savingAddress}
                      className="rounded-xl bg-violet-700 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {savingAddress
                        ? t("checkoutPage.saveAddressLoading")
                        : t("checkoutPage.saveAddress")}
                    </button>

                    <button
                      type="button"
                      disabled={savingAddress}
                      onClick={() => {
                        setShowForm(false);
                        setErrors({});
                        setForm(initialForm);
                      }}
                      className="rounded-xl border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                    >
                      {t("common.cancel")}
                    </button>
                  </div>
                </form>
              )}
            </section>

            {/* Payment Method */}
            <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-medium text-violet-600">STEP 02</p>

              <h2 className="mt-1 text-xl font-bold text-gray-900">
                {t("checkoutPage.paymentMethod")}
              </h2>

              <div className="mt-5 flex items-center gap-4 rounded-xl border-2 border-violet-600 bg-violet-50 p-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-2xl">
                  💵
                </div>

                <div className="flex-1">
                  <h3 className="font-bold text-gray-900">
                    {t("checkoutPage.cod")}
                  </h3>
                  <p className="mt-1 text-sm text-gray-600">
                    {t("checkoutPage.paymentDescription")}
                  </p>
                </div>

                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-700 text-xs text-white">
                  ✓
                </div>
              </div>

              <p className="mt-3 text-xs text-gray-500">
                {t("checkoutPage.paymentAvailable")}
              </p>
            </section>
          </div>

          {/* Order Summary */}
          <aside className="lg:sticky lg:top-6">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="mb-6">
                <p className="text-sm font-medium text-violet-600">
                  {t("checkoutPage.finalStep")}
                </p>
                <h2 className="mt-1 text-xl font-bold text-gray-900">
                  {t("checkoutPage.orderSummary")}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {t("checkoutPage.productCount", {
                    count: cartItems.length,
                  })}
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
                        {t("checkoutPage.quantity", {
                          count: item.quantity,
                        })}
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
                  <span>{t("checkoutPage.subtotal")}</span>
                  <span className="font-medium text-gray-900">
                    ₹{formatPrice(subtotal)}
                  </span>
                </div>

                <div className="flex justify-between text-sm text-gray-600">
                  <span>{t("checkoutPage.shipping")}</span>
                  <span className="font-medium text-gray-900">
                    ₹{formatPrice(shipping)}
                  </span>
                </div>

                <div className="flex justify-between border-t border-dashed border-gray-300 pt-4">
                  <span className="text-base font-bold text-gray-900">
                    {t("checkoutPage.totalAmount")}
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
                {placingOrder
                  ? t("checkoutPage.placingOrder")
                  : `${t("checkoutPage.placeOrder")} →`}
              </button>

              {showForm && (
                <p className="mt-3 text-center text-xs text-orange-600">
                  {t("checkoutPage.formWarning")}
                </p>
              )}

              <div className="mt-5 flex items-center justify-center gap-2 text-xs text-gray-500">
                <span>🔒</span>
                <span>{t("checkoutPage.secureInfo")}</span>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-4">
              <p className="text-sm font-semibold text-green-800">
                ✓ {t("checkoutPage.easyCheckout")}
              </p>
              <p className="mt-1 text-xs text-green-700">
                {t("checkoutPage.deliveryPayment")}
              </p>
            </div>
          </aside>
        </div>
      </div>

      {/* Order Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showOrderDialog}
        title={t("checkoutPage.confirmTitle")}
        message={t("checkoutPage.confirmMessage", {
          amount: formatPrice(total),
        })}
        confirmText={t("checkoutPage.confirmOrder")}
        cancelText={t("checkoutPage.reviewOrder")}
        onConfirm={confirmPlaceOrder}
        onClose={() => {
          if (!placingOrder) {
            setShowOrderDialog(false);
          }
        }}
        loading={placingOrder}
        variant="primary"
      />
    </div>
  );
}

export default Checkout;
