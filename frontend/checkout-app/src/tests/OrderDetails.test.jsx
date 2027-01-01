
import { describe, it, expect, vi, beforeEach } from "vitest";

import {
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react";

import OrderDetails from "../OrderDetails";

import {
  getOrderById,
  getOrderReviews,
  createProductReview,
  updateProductReview,
  cancelOrder,
} from "../api/checkoutApi";

import { getApiErrorMessage } from "../utils/apiError";

// Mock API
vi.mock("../api/checkoutApi", () => ({
  getOrderById: vi.fn(),
  getOrderReviews: vi.fn(),
  createProductReview: vi.fn(),
  updateProductReview: vi.fn(),
  cancelOrder: vi.fn(),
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
vi.mock("react-router-dom", () => ({
  Link: ({ to, children, ...props }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useParams: () => ({
    id: "100",
  }),
}));

// Mock ConfirmDialog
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

        <button onClick={onConfirm}>
          {confirmText}
        </button>

        <button onClick={onClose}>
          {cancelText}
        </button>
      </div>
    );
  },
}));

// Mock OrderTimeline
vi.mock("../components/OrderTimeline", () => ({
  default: () => <div>Order Timeline</div>,
}));

// Mock ReturnRequestForm
vi.mock("../components/ReturnRequestForm", () => ({
  default: () => <div>Return Request Form</div>,
}));

const mockOrder = {
  id: 100,
  order_number: "ORD-100",
  created_at: "2026-01-01T12:00:00Z",
  status: "pending",

  items: [
    {
      id: 1,
      product_id: 10,
      product_name: "Running Shoes",
      quantity: 2,
      line_total: "4000.00",
    },
  ],

  subtotal: "4000.00",
  shipping_amount: "50.00",
  total_amount: "4050.00",

  address: {
    full_name: "Rahul Sharma",
    phone: "9876543210",
    address_line1: "123 Main Street",
    address_line2: "Near City Mall",
    city: "Ahmedabad",
    state: "Gujarat",
    postal_code: "380001",
    country: "India",
  },

  payment: {
    payment_method: "COD",
    payment_status: "pending",
  },
};

const deliveredOrder = {
  ...mockOrder,
  status: "delivered",
};

describe("OrderDetails Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    getOrderById.mockResolvedValue({
      data: mockOrder,
    });

    getOrderReviews.mockResolvedValue({
      data: [],
    });

    createProductReview.mockResolvedValue({
      data: {
        data: {
          id: 5,
          rating: 5,
          review: "Excellent product",
        },
        message: "Review submitted successfully.",
      },
    });

    updateProductReview.mockResolvedValue({
      data: {
        data: {
          rating: 4,
          review: "Updated review",
        },
        message: "Review updated successfully.",
      },
    });

    cancelOrder.mockResolvedValue({
      data: {
        message: "Order cancelled successfully.",
      },
    });

    getApiErrorMessage.mockReturnValue(
      "Something went wrong."
    );
  });

  // Test 1: Loading state
  it("displays loading message", () => {
    getOrderById.mockReturnValue(
      new Promise(() => {})
    );

    render(<OrderDetails />);

    expect(
      screen.getByText("orderDetails.loading")
    ).toBeInTheDocument();
  });

  // Test 2: Order details
  it("displays order details", async () => {
    render(<OrderDetails />);

    expect(
      await screen.findByText("ORD-100")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Running Shoes")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Order Timeline")
    ).toBeInTheDocument();
  });

  // Test 3: Price summary
  it("displays order price summary", async () => {
    render(<OrderDetails />);

    await screen.findByText("ORD-100");

    expect(
      screen.getAllByText("₹4,000.00")
    ).toHaveLength(2);

    expect(
      screen.getByText("₹50.00")
    ).toBeInTheDocument();

    expect(
      screen.getByText("₹4,050.00")
    ).toBeInTheDocument();
  });

  // Test 4: Delivery address
  it("displays delivery address", async () => {
    render(<OrderDetails />);

    await screen.findByText("ORD-100");

    await waitFor(() => {
      expect(document.body.textContent).toContain(
        "Rahul Sharma"
      );
    });

    const pageText = document.body.textContent;

    expect(pageText).toContain("123 Main Street");
    expect(pageText).toContain("Ahmedabad");
    expect(pageText).toContain("9876543210");
  });

  // Test 5: Payment information
  it("displays payment information", async () => {
    render(<OrderDetails />);

    await screen.findByText("ORD-100");

    await waitFor(() => {
      expect(document.body.textContent).toContain("COD");
    });

    const pageText = document.body.textContent;

    expect(pageText).toContain("orderDetails.status.pending");
    expect(pageText).toContain(
      "orderDetails.pendingPaymentInfo"
    );
  });

  // Test 6: API error
  it("displays error when order API fails", async () => {
    getOrderById.mockRejectedValue(
      new Error("Server error")
    );

    getApiErrorMessage.mockReturnValue(
      "Unable to load order."
    );

    render(<OrderDetails />);

    expect(
      await screen.findByText("Unable to load order.")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", {
        name: /orderDetails.backToOrders/,
      })
    ).toHaveAttribute("href", "/orders");
  });

  // Test 7: Cancel confirmation
  it("opens cancel order confirmation dialog", async () => {
    render(<OrderDetails />);

    await screen.findByText("ORD-100");

    fireEvent.click(
      screen.getByRole("button", {
        name: "orderDetails.cancelOrder",
      })
    );

    expect(
      screen.getByText("orderDetails.cancelTitle")
    ).toBeInTheDocument();

    expect(
      screen.getByText("orderDetails.cancelMessage")
    ).toBeInTheDocument();
  });

  // Test 8: Cancel order
  it("cancels order after confirmation", async () => {
    render(<OrderDetails />);

    await screen.findByText("ORD-100");

    fireEvent.click(
      screen.getByRole("button", {
        name: "orderDetails.cancelOrder",
      })
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "orderDetails.confirmCancel",
      })
    );

    await waitFor(() => {
      expect(cancelOrder).toHaveBeenCalledWith("100");
    });

    expect(
      await screen.findByText(
        "Order cancelled successfully."
      )
    ).toBeInTheDocument();

    expect(getOrderById).toHaveBeenCalledTimes(2);
  });

  // Test 9: Delivered order review section
  it("displays product review section for delivered order", async () => {
    getOrderById.mockResolvedValue({
      data: deliveredOrder,
    });

    render(<OrderDetails />);

    await waitFor(() => {
      expect(getOrderReviews).toHaveBeenCalledWith("100");
    });

    expect(
      await screen.findByText("orderDetails.rateProducts")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Return Request Form")
    ).toBeInTheDocument();

    expect(
  screen.getAllByText("Running Shoes").length
).toBeGreaterThan(0);
  });

  // Test 10: Rating validation
  it("shows error when rating is not selected", async () => {
    getOrderById.mockResolvedValue({
      data: deliveredOrder,
    });

    render(<OrderDetails />);

    await screen.findByText("orderDetails.rateProducts");

    fireEvent.click(
      screen.getByRole("button", {
        name: "orderDetails.submitReview",
      })
    );

    expect(
      await screen.findByText("orderDetails.selectRating")
    ).toBeInTheDocument();

    expect(createProductReview).not.toHaveBeenCalled();
  });

// Test 11: Submit product review successfully
it("submits product review successfully", async () => {
  getOrderById.mockResolvedValue({
    data: deliveredOrder,
  });

  render(<OrderDetails />);

  // Wait until order and existing reviews finish loading
  await screen.findByText("orderDetails.rateProducts");

  await waitFor(() => {
    expect(
      screen.queryByText("orderDetails.loading")
    ).not.toBeInTheDocument();
  });

  // Select 5-star rating
  const ratingButtons = screen.getAllByRole("button", {
    name: "orderDetails.rateOutOfFive",
  });

  fireEvent.click(ratingButtons[4]);

  // Enter review
  fireEvent.change(
    screen.getByPlaceholderText(
      "orderDetails.reviewPlaceholder"
    ),
    {
      target: {
        value: "Excellent product",
      },
    }
  );

  // Submit review
  fireEvent.click(
    screen.getByRole("button", {
      name: "orderDetails.submitReview",
    })
  );

  // Check API call
  await waitFor(() => {
    expect(createProductReview).toHaveBeenCalledWith({
      product_id: 10,
      order_id: 100,
      rating: 5,
      review: "Excellent product",
    });
  });

  expect(
  await screen.findByText(/orderDetails\.reviewSubmitted/)
).toBeInTheDocument();

  expect(
    screen.getByText("Excellent product")
  ).toBeInTheDocument();
});

});
