import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import Cart from "../Cart";

import {
  getCart,
  updateCartItem,
  removeCartItem,
} from "../api/cartApi";

import { getApiErrorMessage } from "../utils/apiError";

// Mock Cart API
vi.mock("../api/cartApi", () => ({
  getCart: vi.fn(),
  updateCartItem: vi.fn(),
  removeCartItem: vi.fn(),
}));

// Mock error utility
vi.mock("../utils/apiError", () => ({
  getApiErrorMessage: vi.fn(),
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
          stock: 5,
          image_url: "https://example.com/shoes.jpg",
        },
      },
    ],
    total: "4000.00",
  },
};

describe("Cart Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    getCart.mockResolvedValue(mockCart);
    updateCartItem.mockResolvedValue({});
    removeCartItem.mockResolvedValue({});

    getApiErrorMessage.mockReturnValue("Something went wrong.");
  });

  // Test 1: Display cart items
  it("displays cart items", async () => {
    render(<Cart />);

    expect(await screen.findByText("Running Shoes"))
      .toBeInTheDocument();

    expect(screen.getByText("₹2,000.00"))
      .toBeInTheDocument();

    expect(screen.getByText("2"))
      .toBeInTheDocument();
  });

  // Test 2: Display empty cart
  it("displays empty cart message", async () => {
    getCart.mockResolvedValue({
      data: {
        items: [],
        total: "0.00",
      },
    });

    render(<Cart />);

    expect(await screen.findByText("cartPage.empty"))
      .toBeInTheDocument();
  });

  // Test 3: Display cart subtotal and total
  it("displays cart subtotal and total", async () => {
    render(<Cart />);

    expect(await screen.findByText("cartPage.summary"))
      .toBeInTheDocument();

    const totals = await screen.findAllByText("₹4,000.00");

    expect(totals).toHaveLength(3);
  });

  // Test 4: Increase quantity
  it("increases product quantity", async () => {
    render(<Cart />);

    await screen.findByText("Running Shoes");

    fireEvent.click(screen.getByRole("button", { name: "+" }));

    await waitFor(() => {
      expect(updateCartItem).toHaveBeenCalledWith(1, 3);
    });
  });

  // Test 5: Decrease quantity
  it("decreases product quantity", async () => {
    render(<Cart />);

    await screen.findByText("Running Shoes");

    fireEvent.click(screen.getByRole("button", { name: "-" }));

    await waitFor(() => {
      expect(updateCartItem).toHaveBeenCalledWith(1, 1);
    });
  });

  // Test 6: Prevent quantity from exceeding stock
  it("does not increase quantity beyond available stock", async () => {
    getCart.mockResolvedValue({
      data: {
        items: [
          {
            id: 1,
            quantity: 5,
            product: {
              id: 10,
              name: "Running Shoes",
              price: 2000,
              stock: 5,
            },
          },
        ],
        total: "10000.00",
      },
    });

    render(<Cart />);

    await screen.findByText("Running Shoes");

    expect(screen.getByRole("button", { name: "+" }))
      .toBeDisabled();

    expect(updateCartItem).not.toHaveBeenCalled();
  });

  // Test 7: Remove cart item
  it("removes product after confirmation", async () => {
    render(<Cart />);

    expect(await screen.findByText("Running Shoes"))
      .toBeInTheDocument();

    // Open confirmation dialog
    fireEvent.click(
      screen.getByRole("button", { name: "cartPage.remove" })
    );

    // Check confirmation dialog
    expect(await screen.findByText("cartPage.removeTitle"))
      .toBeInTheDocument();

    // Prepare empty cart response for refresh
    getCart.mockResolvedValue({
      data: {
        items: [],
        total: "0.00",
      },
    });

    // Confirm removal
    fireEvent.click(
      screen.getByRole("button", { name: "cartPage.confirmRemove" })
    );

    // Verify remove API
    await waitFor(() => {
      expect(removeCartItem).toHaveBeenCalledWith(1);
    });

    // Verify empty cart
    expect(await screen.findByText("cartPage.empty"))
      .toBeInTheDocument();
  });

  // Test 8: API error
  it("displays error when cart API fails", async () => {
    getCart.mockRejectedValue(new Error("Server error"));

    getApiErrorMessage.mockReturnValue("Unable to load cart.");

    render(<Cart />);

    expect(await screen.findByText("Unable to load cart."))
      .toBeInTheDocument();
  });
});
