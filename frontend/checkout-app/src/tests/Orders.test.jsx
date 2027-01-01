import { describe, it, expect, vi, beforeEach } from "vitest";

import {
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react";

import Orders from "../Orders";

import { getOrders } from "../api/checkoutApi";
import { getApiErrorMessage } from "../utils/apiError";

// Mock API
vi.mock("../api/checkoutApi", () => ({
  getOrders: vi.fn(),
}));

// Mock error utility
vi.mock("../utils/apiError", () => ({
  getApiErrorMessage: vi.fn(),
}));

// Mock translation
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key) => key,
    i18n: {
      resolvedLanguage: "en",
    },
  }),
}));

// Mock React Router
const mockNavigate = vi.fn();

vi.mock("react-router-dom", () => ({
  Link: ({ to, children, ...props }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => mockNavigate,
}));

const mockOrders = {
  data: [
    {
      id: 1,
      order_number: "ORD-100",
      created_at: "2026-01-01T12:00:00Z",
      total_amount: "4050.00",
      status: "pending",
      items: [
        {
          id: 1,
          product_name: "Running Shoes",
          quantity: 2,
        },
      ],
      payment: {
        payment_method: "COD",
      },
    },
    {
      id: 2,
      order_number: "ORD-101",
      created_at: "2026-01-02T12:00:00Z",
      total_amount: "2500.00",
      status: "delivered",
      items: [
        {
          id: 2,
          product_name: "Sports Shoes",
          quantity: 1,
        },
      ],
      payment: {
        payment_method: "COD",
      },
    },
  ],
};

describe("Orders Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    getOrders.mockResolvedValue(mockOrders);

    getApiErrorMessage.mockReturnValue(
      "Something went wrong."
    );
  });

  // Test 1: Display loading state
  it("displays loading message", () => {
    getOrders.mockReturnValue(
      new Promise(() => {})
    );

    render(<Orders />);

    expect(
      screen.getByText("ordersPage.loading")
    ).toBeInTheDocument();
  });

  // Test 2: Display orders
  it("displays customer orders", async () => {
    render(<Orders />);

    expect(
      await screen.findByText("ORD-100")
    ).toBeInTheDocument();

    expect(
      screen.getByText("ORD-101")
    ).toBeInTheDocument();
  });

  // Test 3: Display order prices
  it("displays formatted order prices", async () => {
    render(<Orders />);

    expect(
      await screen.findByText("ORD-100")
    ).toBeInTheDocument();

    expect(
      screen.getByText("₹4,050.00")
    ).toBeInTheDocument();

    expect(
      screen.getByText("₹2,500.00")
    ).toBeInTheDocument();
  });

  // Test 4: Display order status and payment
  it("displays order status and payment method", async () => {
    render(<Orders />);

    expect(
      await screen.findByText("ORD-100")
    ).toBeInTheDocument();

    expect(
      screen.getByText("ordersPage.status.pending")
    ).toBeInTheDocument();

    expect(
      screen.getByText("ordersPage.status.delivered")
    ).toBeInTheDocument();

    expect(
      screen.getAllByText("COD")
    ).toHaveLength(2);
  });

  // Test 5: Display empty orders
  it("displays empty orders message", async () => {
    getOrders.mockResolvedValue({
      data: [],
    });

    render(<Orders />);

    expect(
      await screen.findByText("ordersPage.emptyTitle")
    ).toBeInTheDocument();

    expect(
      screen.getByText("ordersPage.emptyDescription")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", {
        name: "ordersPage.startShopping",
      })
    ).toHaveAttribute("href", "/products");
  });

  // Test 6: Navigate to order details
  it("navigates to order details", async () => {
    render(<Orders />);

    expect(
      await screen.findByText("ORD-100")
    ).toBeInTheDocument();

    const viewButtons = screen.getAllByRole("button", {
      name: /ordersPage.viewDetails/,
    });

    fireEvent.click(viewButtons[0]);

    expect(mockNavigate).toHaveBeenCalledWith(
      "/orders/1"
    );
  });

  // Test 7: Display API error
  it("displays error when orders API fails", async () => {
    getOrders.mockRejectedValue(
      new Error("Server error")
    );

    getApiErrorMessage.mockReturnValue(
      "Unable to load orders."
    );

    render(<Orders />);

    expect(
      await screen.findByText("Unable to load orders.")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "ordersPage.retry",
      })
    ).toBeInTheDocument();
  });

  // Test 8: Retry API after error
  it("retries fetching orders after clicking retry", async () => {
    getOrders
      .mockRejectedValueOnce(
        new Error("Server error")
      )
      .mockResolvedValueOnce(mockOrders);

    render(<Orders />);

    expect(
      await screen.findByText("Something went wrong.")
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: "ordersPage.retry",
      })
    );

    expect(
      await screen.findByText("ORD-100")
    ).toBeInTheDocument();

    expect(getOrders).toHaveBeenCalledTimes(2);
  });
});
