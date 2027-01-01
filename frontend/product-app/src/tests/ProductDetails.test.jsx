import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import ProductDetails from "../ProductDetails";

import { getProductById, getProductReviews } from "../api/productApi";

// Mock API functions
vi.mock("../api/productApi", () => ({
  getProductById: vi.fn(),
  getProductReviews: vi.fn(),
}));

// Mock translation
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key, options) => {
      if (key === "productDetails.reviews") {
        return `${options.count} reviews`;
      }

      if (key === "productDetails.inStock") {
        return `In Stock (${options.count} available)`;
      }

      if (key === "productDetails.basedOnReviews") {
        return `Based on ${options.count} reviews`;
      }

      if (key === "productDetails.page") {
        return `Page ${options.current} of ${options.last}`;
      }

      return key;
    },
    i18n: {
      language: "en",
    },
  }),
}));

const mockProduct = {
  id: 1,
  name: "Running Shoes",
  price: 2000,
  stock: 5,
  description: "Comfortable running shoes",
  image_url: "https://example.com/shoes.jpg",
  category: {
    name: "Shoes",
  },
};

const mockReviews = {
  data: {
    data: [
      {
        id: 1,
        rating: 5,
        review: "Excellent product!",
        created_at: "2026-12-20T10:00:00",
        user: {
          name: "Rahul",
        },
      },
    ],
    last_page: 1,
  },
  average_rating: 5,
  total_reviews: 1,
};

describe("ProductDetails Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    getProductById.mockResolvedValue({
      data: mockProduct,
    });

    getProductReviews.mockResolvedValue(mockReviews);
  });

  // Test 1: Display product details
  it("displays product details", async () => {
    render(<ProductDetails id="1" />);

    expect(
      await screen.findByRole("heading", {
        name: "Running Shoes",
      }),
    ).toBeInTheDocument();

    expect(screen.getByText("Comfortable running shoes")).toBeInTheDocument();

    expect(screen.getByText("₹2,000")).toBeInTheDocument();
  });

  // Test 2: Display loading state
  it("displays loading message", () => {
    getProductById.mockReturnValue(new Promise(() => {}));

    getProductReviews.mockReturnValue(new Promise(() => {}));

    render(<ProductDetails id="1" />);

    expect(screen.getByText("productDetails.loading")).toBeInTheDocument();
  });

  // Test 3: Handle invalid product ID
  it("displays an error for invalid product ID", async () => {
    render(<ProductDetails id="" />);

    expect(
      await screen.findByText("productDetails.invalidId"),
    ).toBeInTheDocument();

    expect(getProductById).not.toHaveBeenCalled();
  });

  // Test 4: Display customer reviews
  it("displays customer reviews", async () => {
    render(<ProductDetails id="1" />);

    expect(await screen.findByText("Excellent product!")).toBeInTheDocument();

    expect(screen.getByText("Rahul")).toBeInTheDocument();
  });

  // Test 5: Handle product API error
  it("displays error when product API fails", async () => {
    getProductById.mockRejectedValue(new Error("Product not found"));

    render(<ProductDetails id="1" />);

    expect(await screen.findByText("Product not found")).toBeInTheDocument();
  });

  // Test 6: Display no reviews message
  it("displays message when no reviews exist", async () => {
    getProductReviews.mockResolvedValue({
      data: {
        data: [],
        last_page: 1,
      },
      average_rating: 0,
      total_reviews: 0,
    });

    render(<ProductDetails id="1" />);

    expect(
      await screen.findByText("productDetails.noReviews"),
    ).toBeInTheDocument();
  });

  // Test 7: Review pagination
  it("loads the next review page", async () => {
    const user = userEvent.setup();

    getProductReviews.mockResolvedValue({
      ...mockReviews,
      data: {
        ...mockReviews.data,
        last_page: 2,
      },
    });

    render(<ProductDetails id="1" />);

    await screen.findByText("Rahul");

    await user.click(
      screen.getByRole("button", {
        name: "productDetails.next",
      }),
    );

    await waitFor(() => {
      expect(getProductReviews).toHaveBeenLastCalledWith("1", 2);
    });
  });
});
