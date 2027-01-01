
import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

import {
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react";

import PaymentHistory from "../PaymentHistory";

import {
  getPaymentHistory,
  getOrderReceipt,
} from "../api/checkoutApi";

import { getApiErrorMessage } from "../utils/apiError";

// Mock API
vi.mock("../api/checkoutApi", () => ({
  getPaymentHistory: vi.fn(),
  getOrderReceipt: vi.fn(),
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
}));

const mockPayments = [
  {
    id: 100,
    order_number: "ORD-100",
    created_at: "2026-01-01T12:00:00Z",
    total_amount: "4050.00",
    payment: {
      payment_method: "COD",
      payment_status: "paid",
    },
  },
  {
    id: 101,
    order_number: "ORD-101",
    created_at: "2026-01-02T12:00:00Z",
    total_amount: "2050.00",
    payment: {
      payment_method: "UPI",
      payment_status: "pending",
    },
  },
  {
    id: 102,
    order_number: "ORD-102",
    created_at: "2026-01-03T12:00:00Z",
    total_amount: "1500.00",
    payment: {
      payment_method: "COD",
      payment_status: "cancelled",
    },
  },
];

const mockAlert = vi.fn();
const mockCreateObjectURL = vi.fn();
const mockRevokeObjectURL = vi.fn();
const mockAnchorClick = vi.fn();

describe("PaymentHistory Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    localStorage.setItem("auth_token", "test-token");

    getPaymentHistory.mockResolvedValue({
      data: mockPayments,
    });

    getOrderReceipt.mockResolvedValue({
      data: new Blob(["PDF content"], {
        type: "application/pdf",
      }),
    });

    getApiErrorMessage.mockReturnValue(
      "Something went wrong."
    );

    mockCreateObjectURL.mockReturnValue(
      "blob:test-receipt"
    );

    vi.stubGlobal("alert", mockAlert);

    vi.spyOn(URL, "createObjectURL").mockImplementation(
      mockCreateObjectURL
    );

    vi.spyOn(URL, "revokeObjectURL").mockImplementation(
      mockRevokeObjectURL
    );

    vi.spyOn(
      HTMLAnchorElement.prototype,
      "click"
    ).mockImplementation(mockAnchorClick);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  // Test 1: Loading state
  it("displays loading message", () => {
    getPaymentHistory.mockReturnValue(
      new Promise(() => {})
    );

    render(<PaymentHistory />);

    expect(
      screen.getByText("paymentHistory.loading")
    ).toBeInTheDocument();
  });

  // Test 2: Display payment history
  it("displays customer payment records", async () => {
    render(<PaymentHistory />);

    expect(
      await screen.findByText("ORD-100")
    ).toBeInTheDocument();

    expect(screen.getByText("ORD-101")).toBeInTheDocument();
    expect(screen.getByText("ORD-102")).toBeInTheDocument();
  });

  // Test 3: Display payment amounts
  it("displays formatted payment amounts", async () => {
    render(<PaymentHistory />);

    await screen.findByText("ORD-100");

    expect(screen.getByText("₹4,050.00")).toBeInTheDocument();
    expect(screen.getByText("₹2,050.00")).toBeInTheDocument();
    expect(screen.getByText("₹1,500.00")).toBeInTheDocument();
  });

  // Test 4: Display payment methods
  it("displays payment methods", async () => {
    render(<PaymentHistory />);

    await screen.findByText("ORD-100");

    expect(screen.getAllByText("COD")).toHaveLength(2);
    expect(screen.getByText("UPI")).toBeInTheDocument();
  });

  // Test 5: Display payment statuses
  it("displays payment statuses and messages", async () => {
    render(<PaymentHistory />);

    await screen.findByText("ORD-100");

    expect(screen.getByText("paymentHistory.status.paid")).toBeInTheDocument();
    expect(screen.getByText("paymentHistory.status.pending")).toBeInTheDocument();
    expect(screen.getByText("paymentHistory.status.cancelled")).toBeInTheDocument();

    expect(screen.getByText("paymentHistory.paidMessage")).toBeInTheDocument();
    expect(screen.getByText("paymentHistory.pendingMessage")).toBeInTheDocument();
    expect(screen.getByText("paymentHistory.cancelledMessage")).toBeInTheDocument();
  });

  // Test 6: Display order links
  it("navigates to order details", async () => {
    render(<PaymentHistory />);

    const orderLink = await screen.findByRole("link", {
      name: "ORD-100",
    });

    expect(orderLink).toHaveAttribute("href", "/orders/100");
  });

  // Test 7: Empty payment history
  it("displays empty payment history message", async () => {
    getPaymentHistory.mockResolvedValue({
      data: [],
    });

    render(<PaymentHistory />);

    expect(
      await screen.findByText("paymentHistory.emptyTitle")
    ).toBeInTheDocument();

    expect(
      screen.getByText("paymentHistory.emptyDescription")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", {
        name: "paymentHistory.startShopping",
      })
    ).toHaveAttribute("href", "/products");
  });

  // Test 8: Ignore orders without payment
  it("displays only orders having payment records", async () => {
    getPaymentHistory.mockResolvedValue({
      data: [
        ...mockPayments,
        {
          id: 103,
          order_number: "ORD-103",
          total_amount: "1000.00",
          payment: null,
        },
      ],
    });

    render(<PaymentHistory />);

    await screen.findByText("ORD-100");

    expect(screen.queryByText("ORD-103")).not.toBeInTheDocument();
  });

  // Test 9: API error
  it("displays error when payment API fails", async () => {
    getPaymentHistory.mockRejectedValue(
      new Error("Server error")
    );

    getApiErrorMessage.mockReturnValue(
      "Unable to load payments."
    );

    render(<PaymentHistory />);

    expect(
      await screen.findByText("Unable to load payments.")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "paymentHistory.retry",
      })
    ).toBeInTheDocument();
  });

  // Test 10: Retry payment history
  it("retries fetching payments after clicking retry", async () => {
    getPaymentHistory
      .mockRejectedValueOnce(new Error("Server error"))
      .mockResolvedValueOnce({
        data: mockPayments,
      });

    getApiErrorMessage.mockReturnValue(
      "paymentHistory.loadFailed"
    );

    render(<PaymentHistory />);

    await screen.findByText("paymentHistory.loadFailed");

    fireEvent.click(
      screen.getByRole("button", {
        name: "paymentHistory.retry",
      })
    );

    expect(
      await screen.findByText("ORD-100")
    ).toBeInTheDocument();

    expect(getPaymentHistory).toHaveBeenCalledTimes(2);
  });

  it("downloads payment receipt successfully", async () => {
  render(<PaymentHistory />);

  await screen.findByText("ORD-100");

  fireEvent.click(
    screen.getByRole("button", {
      name: /paymentHistory\.downloadReceipt/,
    })
  );

  await waitFor(() => {
    expect(getOrderReceipt).toHaveBeenCalledWith(100);
    expect(URL.createObjectURL).toHaveBeenCalled();
    expect(mockAnchorClick).toHaveBeenCalled();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(
      "blob:test-receipt"
    );
  });
});

  it("displays alert when receipt download fails", async () => {
  getOrderReceipt.mockRejectedValue(
    new Error("Download failed")
  );

  render(<PaymentHistory />);

  await screen.findByText("ORD-100");

  fireEvent.click(
    screen.getByRole("button", {
      name: /paymentHistory\.downloadReceipt/,
    })
  );

  await waitFor(() => {
    expect(mockAlert).toHaveBeenCalledWith(
      "Something went wrong."
    );
  });
});
});
