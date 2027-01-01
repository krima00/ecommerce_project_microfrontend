
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Products from "../Products";

import {
  getCategories,
  getProducts,
  addProductToCart,
} from "../api/productApi";

// Mock API functions
vi.mock("../api/productApi", () => ({
  getCategories: vi.fn(),
  getProducts: vi.fn(),
  addProductToCart: vi.fn(),
}));

// Mock translation
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key, options) => {
      if (key === "productPage.showing") {
        return `Showing ${options.count} of ${options.total}`;
      }

      if (key === "productPage.reviews") {
        return `${options.count} reviews`;
      }

      return key;
    },
  }),
}));

const mockProducts = [
  {
    id: 1,
    name: "Running Shoes",
    price: 2000,
    stock: 5,
    description: "Comfortable running shoes",
    image_url: "https://example.com/shoes.jpg",
    category: {
      name: "Shoes",
    },
    reviews_count: 0,
    average_rating: 0,
  },
];

describe("Products Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    localStorage.setItem("auth_token", "test-token");

    getCategories.mockResolvedValue({
      data: [{ id: 1, name: "Shoes", slug: "shoes" }],
    });

    getProducts.mockResolvedValue({
      data: mockProducts,
      pagination: {
        current_page: 1,
        last_page: 1,
        total: 1,
        per_page: 12,
      },
    });

    addProductToCart.mockResolvedValue({
      success: true,
    });
  });

  // Test 1: Display products
  it("displays products from the API", async () => {
    render(<Products />);

    expect(
      await screen.findByText("Running Shoes"),
    ).toBeInTheDocument();

    expect(
  screen.getByRole("option", { name: "Shoes" }),
).toBeInTheDocument();
  });

  // Test 2: Display empty message
  it("displays a message when no products are available", async () => {
    getProducts.mockResolvedValue({
      data: [],
      pagination: {
        current_page: 1,
        last_page: 1,
        total: 0,
        per_page: 12,
      },
    });

    render(<Products />);

    expect(
      await screen.findByText("productPage.noProducts"),
    ).toBeInTheDocument();
  });

  // Test 3: Display API error
  it("displays an error when product loading fails", async () => {
    getProducts.mockRejectedValue(
      new Error("Unable to load products"),
    );

    render(<Products />);

    expect(
      await screen.findByText("Unable to load products"),
    ).toBeInTheDocument();
  });

  // Test 4: Search products
  it("sends the search value to the API", async () => {
    const user = userEvent.setup();

    render(<Products />);

    await screen.findByText("Running Shoes");

    const searchInput = screen.getByPlaceholderText(
      "productPage.searchPlaceholder",
    );

    await user.type(searchInput, "Shoes");

    await waitFor(() => {
      expect(getProducts).toHaveBeenLastCalledWith(
        expect.objectContaining({
          search: "Shoes",
        }),
      );
    });
  });

  // Test 5: Filter by category
  it("sends the selected category to the API", async () => {
    const user = userEvent.setup();

    render(<Products />);

    await screen.findByText("Running Shoes");

    const categorySelect = screen.getByRole("combobox");

    await user.selectOptions(categorySelect, "shoes");

    await waitFor(() => {
      expect(getProducts).toHaveBeenLastCalledWith(
        expect.objectContaining({
          category: "shoes",
        }),
      );
    });
  });

  // Test 6: Add product to cart
  it("adds a product to the cart", async () => {
    const user = userEvent.setup();

    render(<Products />);

    await screen.findByText("Running Shoes");

    await user.click(
      screen.getByRole("button", {
        name: "productPage.addToCart",
      }),
    );

    await waitFor(() => {
      expect(addProductToCart).toHaveBeenCalledWith(1, 1);
    });

    expect(
      await screen.findByText("productMessages.added"),
    ).toBeInTheDocument();
  });
});
