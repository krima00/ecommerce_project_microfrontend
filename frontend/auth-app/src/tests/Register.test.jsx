import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import Register from "../Register";
import { registerUser } from "../api/authApi";
import {
  getApiErrorMessage,
  getValidationErrors,
} from "../utils/apiError";

// Mock API
vi.mock("../api/authApi", () => ({
  registerUser: vi.fn(),
}));

// Mock error utilities
vi.mock("../utils/apiError", () => ({
  getApiErrorMessage: vi.fn(),
  getValidationErrors: vi.fn(),
}));

// Mock navigation and Link
const mockNavigate = vi.fn();

vi.mock("react-router-dom", () => ({
  Link: ({ children, to }) => <a href={to}>{children}</a>,
  useNavigate: () => mockNavigate,
}));

// Mock translation
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key, fallback) => fallback || key,
  }),
}));

describe("Register Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    localStorage.clear();

    getApiErrorMessage.mockReturnValue("Registration failed.");
    getValidationErrors.mockReturnValue({});
  });

  // Test 1: Display register form
  it("displays register form", () => {
    render(<Register />);

    expect(
      screen.getByRole("heading", { name: "authPage.createAccount" }),
    ).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText("authPage.namePlaceholder"),
    ).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText("authPage.emailPlaceholder"),
    ).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText("authPage.passwordMinimum"),
    ).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText("authPage.confirmPasswordPlaceholder"),
    ).toBeInTheDocument();
  });

  // Test 2: Empty fields validation
  it("shows validation errors when fields are empty", async () => {
    render(<Register />);

    fireEvent.click(
      screen.getByRole("button", { name: "authPage.register" }),
    );

    expect(await screen.findByText("Name is required."))
      .toBeInTheDocument();

    expect(screen.getByText("Email is required."))
      .toBeInTheDocument();

    expect(screen.getByText("Password is required."))
      .toBeInTheDocument();

    expect(screen.getByText("Please confirm your password."))
      .toBeInTheDocument();

    expect(registerUser).not.toHaveBeenCalled();
  });

  // Test 3: Name minimum validation
  it("shows error when name has less than 2 characters", async () => {
    render(<Register />);

    fireEvent.change(
      screen.getByPlaceholderText("authPage.namePlaceholder"),
      { target: { value: "A" } },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "authPage.register" }),
    );

    expect(
      await screen.findByText(
        "Name must contain at least 2 characters.",
      ),
    ).toBeInTheDocument();

    expect(registerUser).not.toHaveBeenCalled();
  });

  // Test 4: Invalid email validation
  it("shows error for invalid email", async () => {
    render(<Register />);

    fireEvent.change(
      screen.getByPlaceholderText("authPage.namePlaceholder"),
      { target: { value: "Rahul" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.emailPlaceholder"),
      { target: { value: "invalid-email" } },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "authPage.register" }),
    );

    expect(
      await screen.findByText("Please enter a valid email address."),
    ).toBeInTheDocument();

    expect(registerUser).not.toHaveBeenCalled();
  });

  // Test 5: Password minimum validation
  it("shows error when password has less than 8 characters", async () => {
    render(<Register />);

    fireEvent.change(
      screen.getByPlaceholderText("authPage.namePlaceholder"),
      { target: { value: "Rahul" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.emailPlaceholder"),
      { target: { value: "rahul@gmail.com" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.passwordMinimum"),
      { target: { value: "12345" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.confirmPasswordPlaceholder"),
      { target: { value: "12345" } },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "authPage.register" }),
    );

    expect(
      await screen.findByText(
        "Password must contain at least 8 characters.",
      ),
    ).toBeInTheDocument();

    expect(registerUser).not.toHaveBeenCalled();
  });

  // Test 6: Password mismatch validation
  it("shows error when passwords do not match", async () => {
    render(<Register />);

    fireEvent.change(
      screen.getByPlaceholderText("authPage.namePlaceholder"),
      { target: { value: "Rahul" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.emailPlaceholder"),
      { target: { value: "rahul@gmail.com" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.passwordMinimum"),
      { target: { value: "password123" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.confirmPasswordPlaceholder"),
      { target: { value: "different123" } },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "authPage.register" }),
    );

    expect(
      await screen.findByText("Passwords do not match."),
    ).toBeInTheDocument();

    expect(registerUser).not.toHaveBeenCalled();
  });

  // Test 7: Successful registration
  it("registers successfully and redirects to cart", async () => {
    registerUser.mockResolvedValue({
      data: {
        token: "test-register-token",
      },
    });

    render(<Register />);

    fireEvent.change(
      screen.getByPlaceholderText("authPage.namePlaceholder"),
      { target: { value: "Rahul" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.emailPlaceholder"),
      { target: { value: "rahul@gmail.com" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.passwordMinimum"),
      { target: { value: "password123" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.confirmPasswordPlaceholder"),
      { target: { value: "password123" } },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "authPage.register" }),
    );

    await waitFor(() => {
      expect(registerUser).toHaveBeenCalledWith({
        name: "Rahul",
        email: "rahul@gmail.com",
        password: "password123",
        password_confirmation: "password123",
      });

      expect(localStorage.getItem("auth_token"))
        .toBe("test-register-token");

      expect(mockNavigate).toHaveBeenCalledWith("/cart");
    });
  });

  // Test 8: Laravel validation errors
  it("displays Laravel validation errors", async () => {
    registerUser.mockRejectedValue(new Error("Validation failed"));

    getValidationErrors.mockReturnValue({
      email: ["The email has already been taken."],
      password: ["The password is too weak."],
    });

    render(<Register />);

    fireEvent.change(
      screen.getByPlaceholderText("authPage.namePlaceholder"),
      { target: { value: "Rahul" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.emailPlaceholder"),
      { target: { value: "rahul@gmail.com" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.passwordMinimum"),
      { target: { value: "password123" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.confirmPasswordPlaceholder"),
      { target: { value: "password123" } },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "authPage.register" }),
    );

    expect(
      await screen.findByText("The email has already been taken."),
    ).toBeInTheDocument();

    expect(
      screen.getByText("The password is too weak."),
    ).toBeInTheDocument();
  });

  // Test 9: General API error
  it("displays general registration error", async () => {
    registerUser.mockRejectedValue(new Error("Server error"));

    getValidationErrors.mockReturnValue({});

    getApiErrorMessage.mockReturnValue("Registration failed.");

    render(<Register />);

    fireEvent.change(
      screen.getByPlaceholderText("authPage.namePlaceholder"),
      { target: { value: "Rahul" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.emailPlaceholder"),
      { target: { value: "rahul@gmail.com" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.passwordMinimum"),
      { target: { value: "password123" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.confirmPasswordPlaceholder"),
      { target: { value: "password123" } },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "authPage.register" }),
    );

    expect(
      await screen.findByText("Registration failed."),
    ).toBeInTheDocument();
  });
});
