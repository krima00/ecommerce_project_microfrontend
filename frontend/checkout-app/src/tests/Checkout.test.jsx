import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import Checkout from "../Checkout";

import {
  getAddresses,
  getCheckoutCart,
  addAddress,
  placeOrder,
} from "../api/checkoutApi";

import { getApiErrorMessage, getValidationErrors } from "../utils/apiError";

// Mock checkout API
vi.mock("../api/checkoutApi", () => ({
  getAddresses: vi.fn(),
  getCheckoutCart: vi.fn(),
  addAddress: vi.fn(),
  placeOrder: vi.fn(),
}));

// Mock error utility
vi.mock("../utils/apiError", () => ({
  getApiErrorMessage: vi.fn(),
  getValidationErrors: vi.fn(),
}));

// Mock translation
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key) => key,
  }),
}));

// Mock confirmation dialog
vi.mock("../../../shared/ConfirmDialog", () => ({
  default: ({
    isOpen,
    title,
    message,
    confirmText,
    cancelText,
    onConfirm,
    onClose,
  }) => {
    if (!isOpen) return null;

    return (
      <div>
        <h2>{title}</h2>
        <p>{message}</p>

        <button onClick={onConfirm}>{confirmText}</button>

        <button onClick={onClose}>{cancelText}</button>
      </div>
    );
  },
}));

const mockAddress = {
  id: 1,
  full_name: "Rahul Sharma",
  phone: "9876543210",
  address_line1: "123 Main Street",
  address_line2: "Near City Mall",
  city: "Ahmedabad",
  state: "Gujarat",
  postal_code: "380001",
  country: "India",
  is_default: true,
};

const mockCart = {
  data: {
    items: [
      {
        id: 1,
        quantity: 2,
        product: {
          id: 10,
          name: "Running Shoes",
          price: 2000,
          image_url: "https://example.com/shoes.jpg",
        },
      },
    ],
  },
};

const emptyCart = {
  data: {
    items: [],
  },
};

describe("Checkout Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    getAddresses.mockResolvedValue({
      data: [mockAddress],
    });

    getCheckoutCart.mockResolvedValue(mockCart);

    addAddress.mockResolvedValue({
      data: {
        data: {
          address: {
            id: 2,
            ...mockAddress,
          },
        },
      },
    });

    placeOrder.mockResolvedValue({
      data: {
        order: {
          id: 100,
          order_number: "ORD-100",
          total_amount: "4050.00",
          payment: {
            payment_status: "pending",
          },
        },
      },
    });

    getApiErrorMessage.mockReturnValue("Something went wrong.");
    getValidationErrors.mockReturnValue({});
  });

  // Test 1: Display checkout page
  it("displays checkout page", async () => {
    render(<Checkout />);

    expect(await screen.findByText("checkoutPage.title")).toBeInTheDocument();

    expect(
      screen.getByText("checkoutPage.deliveryAddress"),
    ).toBeInTheDocument();
  });

  // Test 2: Display saved address
  it("displays saved delivery address", async () => {
    render(<Checkout />);

    await screen.findByText("Rahul Sharma");

    expect(document.body.textContent).toContain("123 Main Street");
    expect(document.body.textContent).toContain("9876543210");
    expect(document.body.textContent).toContain("Ahmedabad");
  });

  // Test 3: Select default address
  it("selects default address automatically", async () => {
    render(<Checkout />);

    await screen.findByText("Rahul Sharma");

    expect(screen.getByRole("radio")).toBeChecked();
  });

  // Test 4: Display cart items and order summary
  it("displays cart items and order summary", async () => {
    render(<Checkout />);

    expect(await screen.findByText("Running Shoes")).toBeInTheDocument();

    expect(screen.getAllByText("₹4,000.00")).toHaveLength(2);

    expect(screen.getByText("₹50.00")).toBeInTheDocument();

    expect(screen.getByText("₹4,050.00")).toBeInTheDocument();
  });

  // Test 5: Display empty cart
  it("displays checkout with empty cart", async () => {
    getCheckoutCart.mockResolvedValue(emptyCart);

    render(<Checkout />);

    await screen.findByText("checkoutPage.title");

    expect(
      screen.getByRole("button", {
        name: /checkoutPage.placeOrder/,
      }),
    ).toBeDisabled();
  });

  // Test 6: Open address form
  it("opens address form", async () => {
    render(<Checkout />);

    await screen.findByText("Rahul Sharma");

    fireEvent.click(
      screen.getByRole("button", {
        name: /\+ checkoutPage.addAddress/,
      }),
    );

    expect(screen.getByText("checkoutPage.newAddress")).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText("checkoutPage.enterFullName"),
    ).toBeInTheDocument();
  });

  // Test 7: Validate empty address form
  it("shows validation errors for empty address form", async () => {
    render(<Checkout />);

    await screen.findByText("Rahul Sharma");

    fireEvent.click(
      screen.getByRole("button", {
        name: /\+ checkoutPage.addAddress/,
      }),
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "checkoutPage.saveAddress",
      }),
    );

    expect(
      await screen.findByText("checkoutErrors.fullNameRequired"),
    ).toBeInTheDocument();

    expect(screen.getByText("checkoutErrors.phone")).toBeInTheDocument();

    expect(screen.getByText("checkoutErrors.addressLine1")).toBeInTheDocument();
  });

  // Test 8: Remove non-numeric characters from phone
  it("allows only 10 digits in phone number", async () => {
    render(<Checkout />);

    await screen.findByText("Rahul Sharma");

    fireEvent.click(
      screen.getByRole("button", {
        name: /\+ checkoutPage.addAddress/,
      }),
    );

    const phoneInput = screen.getByPlaceholderText(
      "checkoutPage.phonePlaceholder",
    );

    fireEvent.change(phoneInput, {
      target: {
        value: "abc987654321012",
      },
    });

    expect(phoneInput).toHaveValue("9876543210");
  });

  // Test 9: Save new address
  it("saves a valid new address", async () => {
    render(<Checkout />);

    await screen.findByText("Rahul Sharma");

    fireEvent.click(
      screen.getByRole("button", {
        name: /\+ checkoutPage.addAddress/,
      }),
    );

    const fields = {
      "checkoutPage.enterFullName": "Amit Sharma",
      "checkoutPage.phonePlaceholder": "9876543210",
      "checkoutPage.addressLine1Placeholder": "45 New Market Road",
      "checkoutPage.addressLine2Placeholder": "Near Park",
      "checkoutPage.cityPlaceholder": "Ahmedabad",
      "checkoutPage.statePlaceholder": "Gujarat",
      "checkoutPage.postalPlaceholder": "380001",
      "checkoutPage.countryPlaceholder": "India",
    };

    Object.entries(fields).forEach(([placeholder, value]) => {
      fireEvent.change(screen.getByPlaceholderText(placeholder), {
        target: { value },
      });
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "checkoutPage.saveAddress",
      }),
    );

    await waitFor(() => {
      expect(addAddress).toHaveBeenCalledWith({
        full_name: "Amit Sharma",
        phone: "9876543210",
        address_line1: "45 New Market Road",
        address_line2: "Near Park",
        city: "Ahmedabad",
        state: "Gujarat",
        postal_code: "380001",
        country: "India",
      });
    });
  });

  // Test 10: Open order confirmation
  it("opens order confirmation dialog", async () => {
    render(<Checkout />);

    await screen.findByText("Running Shoes");

    fireEvent.click(
      screen.getByRole("button", {
        name: /checkoutPage.placeOrder/,
      }),
    );

    expect(
      await screen.findByText("checkoutPage.confirmTitle"),
    ).toBeInTheDocument();
  });

  // Test 11: Place order successfully
  it("places order after confirmation", async () => {
    render(<Checkout />);

    await screen.findByText("Running Shoes");

    fireEvent.click(
      screen.getByRole("button", {
        name: /checkoutPage.placeOrder/,
      }),
    );

    await screen.findByText("checkoutPage.confirmTitle");

    fireEvent.click(
      screen.getByRole("button", {
        name: "checkoutPage.confirmOrder",
      }),
    );

    await waitFor(() => {
      expect(placeOrder).toHaveBeenCalledWith(1);
    });

    expect(await screen.findByText("ORD-100")).toBeInTheDocument();

    expect(screen.getByText("checkoutPage.orderConfirmed")).toBeInTheDocument();
  });

  // Test 12: Display API error
  it("displays error when checkout API fails", async () => {
    getAddresses.mockRejectedValue(new Error("Server error"));

    getApiErrorMessage.mockReturnValue("Unable to load checkout.");

    render(<Checkout />);

    expect(
      await screen.findByText("Unable to load checkout."),
    ).toBeInTheDocument();
  });
});
