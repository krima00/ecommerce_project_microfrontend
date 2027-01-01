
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

import ReturnRequests from "../ReturnRequests";

import {
  getReturnRequests,
  cancelReturnRequest,
} from "../api/checkoutApi";

import { getApiErrorMessage } from "../utils/apiError";

// Mock API
vi.mock("../api/checkoutApi", () => ({
  getReturnRequests: vi.fn(),
  cancelReturnRequest: vi.fn(),
}));

// Mock error helper
vi.mock("../utils/apiError", () => ({
  getApiErrorMessage: vi.fn(),
}));

// Mock translation
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key, options) =>
      options?.id ? `${key} ${options.id}` : key,
    i18n: { language: "en" },
  }),
}));

// Mock Link
vi.mock("react-router-dom", () => ({
  Link: ({ to, children, ...props }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

describe("ReturnRequests Component", () => {
  const mockReturns = [
    {
      id: 1,
      order_id: 100,
      status: "pending",
      reason: "Product is damaged",
      created_at: "2026-12-20T10:00:00Z",
      order: {
        order_number: "ORD-100",
      },
      items: [
        {
          id: 1,
          product_name: "Running Shoes",
          quantity: 2,
          line_total: 4000,
        },
      ],
      admin_note: "Return request received.",
      refund: null,
    },
    {
      id: 2,
      order_id: 101,
      status: "completed",
      reason: "Wrong size",
      created_at: "2026-12-21T10:00:00Z",
      order: {
        order_number: "ORD-101",
      },
      items: [
        {
          id: 2,
          product_name: "Casual Shoes",
          quantity: 1,
          line_total: 2000,
        },
      ],
      admin_note: null,
      refund: {
        amount: 2000,
        status: "completed",
        refund_method: "UPI",
        transaction_reference: "REF12345",
        processed_at: "2026-12-22T10:00:00Z",
      },
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();

    getReturnRequests.mockResolvedValue({
      data: {
        data: mockReturns,
      },
    });

    cancelReturnRequest.mockResolvedValue({
      message: "Return request cancelled successfully.",
    });

    getApiErrorMessage.mockReturnValue("Something went wrong.");

    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  // 1. Loading state
  it("shows loading message", () => {
    getReturnRequests.mockReturnValue(new Promise(() => {}));

    render(<ReturnRequests />);

    expect(
      screen.getByText("returnRequestsPage.loading")
    ).toBeInTheDocument();
  });

  // 2. Display return requests
  it("displays return requests", async () => {
    render(<ReturnRequests />);

    expect(await screen.findByText(/ORD-100/)).toBeInTheDocument();
    expect(screen.getByText(/ORD-101/)).toBeInTheDocument();
  });

  // 3. Display return reason
  it("displays return reasons", async () => {
    render(<ReturnRequests />);

    expect(
      await screen.findByText("Product is damaged")
    ).toBeInTheDocument();

    expect(screen.getByText("Wrong size")).toBeInTheDocument();
  });

  // 4. Display returned products
  it("displays returned product details", async () => {
    render(<ReturnRequests />);

    expect(
      await screen.findByText("Running Shoes")
    ).toBeInTheDocument();

    expect(screen.getByText("Casual Shoes")).toBeInTheDocument();

    expect(screen.getByText(/quantity: 2/i)).toBeInTheDocument();
    expect(screen.getByText(/quantity: 1/i)).toBeInTheDocument();
  });

  // 5. Display refund information
  it("displays refund information", async () => {
    render(<ReturnRequests />);

    expect(
      await screen.findByText(/returnRequestsPage\.refundInformation/)
    ).toBeInTheDocument();

    expect(screen.getByText("REF12345")).toBeInTheDocument();
    expect(screen.getByText("UPI")).toBeInTheDocument();

    expect(
      screen.getByText(/returnRequestsPage\.refundCompleted/)
    ).toBeInTheDocument();
  });

  // 6. Display admin note
  it("displays admin note", async () => {
    render(<ReturnRequests />);

    expect(
      await screen.findByText("Return request received.")
    ).toBeInTheDocument();
  });

  // 7. Empty state
  it("displays empty state when there are no return requests", async () => {
    getReturnRequests.mockResolvedValue({
      data: { data: [] },
    });

    render(<ReturnRequests />);

    expect(
      await screen.findByText("returnRequestsPage.emptyTitle")
    ).toBeInTheDocument();
  });

  // 8. API error
  it("displays API error", async () => {
    getReturnRequests.mockRejectedValue(new Error("Server error"));

    render(<ReturnRequests />);

    expect(
      await screen.findByText("Something went wrong.")
    ).toBeInTheDocument();
  });

  // 9. Retry API request
  it("retries fetching return requests", async () => {
    getReturnRequests
      .mockRejectedValueOnce(new Error("Server error"))
      .mockResolvedValueOnce({
        data: { data: mockReturns },
      });

    getApiErrorMessage.mockReturnValue(
      "returnRequestsErrors.loadFailed"
    );

    render(<ReturnRequests />);

    expect(
      await screen.findByText("returnRequestsErrors.loadFailed")
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: "returnRequestsPage.refresh",
      })
    );

    expect(
      await screen.findByText(/ORD-100/)
    ).toBeInTheDocument();

    expect(getReturnRequests).toHaveBeenCalledTimes(2);
  });

  // 10. Cancel button only for pending requests
  it("shows cancel button only for pending requests", async () => {
    render(<ReturnRequests />);

    await screen.findByText(/ORD-100/);

    expect(
      screen.getAllByRole("button", {
        name: "returnRequestsPage.cancelRequest",
      })
    ).toHaveLength(1);
  });

  // 11. Successful cancellation
  it("cancels return request successfully", async () => {
    render(<ReturnRequests />);

    await screen.findByText(/ORD-100/);

    fireEvent.click(
      screen.getByRole("button", {
        name: "returnRequestsPage.cancelRequest",
      })
    );

    await waitFor(() => {
      expect(window.confirm).toHaveBeenCalled();
      expect(cancelReturnRequest).toHaveBeenCalledWith(1);
    });

    expect(
      await screen.findByText(
        "Return request cancelled successfully."
      )
    ).toBeInTheDocument();

    expect(getReturnRequests).toHaveBeenCalledTimes(2);
  });

  // 12. Cancellation rejected by user
  it("does not cancel when user rejects confirmation", async () => {
    window.confirm.mockReturnValue(false);

    render(<ReturnRequests />);

    await screen.findByText(/ORD-100/);

    fireEvent.click(
      screen.getByRole("button", {
        name: "returnRequestsPage.cancelRequest",
      })
    );

    expect(window.confirm).toHaveBeenCalled();
    expect(cancelReturnRequest).not.toHaveBeenCalled();
  });

  // 13. Cancellation API error
  it("displays error when cancellation fails", async () => {
    cancelReturnRequest.mockRejectedValue(
      new Error("Cancellation failed")
    );

    getApiErrorMessage.mockReturnValue(
      "returnRequestsErrors.cancelFailed"
    );

    render(<ReturnRequests />);

    await screen.findByText(/ORD-100/);

    fireEvent.click(
      screen.getByRole("button", {
        name: "returnRequestsPage.cancelRequest",
      })
    );

    expect(
      await screen.findByText(
        "returnRequestsErrors.cancelFailed"
      )
    ).toBeInTheDocument();
  });
});
