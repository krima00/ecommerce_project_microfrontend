
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import Login from "../Login";
import { loginUser } from "../api/authApi";
import {
  getApiErrorMessage,
  getValidationErrors,
} from "../utils/apiError";

// Mock API
vi.mock("../api/authApi", () => ({
  loginUser: vi.fn(),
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
    t: (key) => key,
  }),
}));

describe("Login Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    localStorage.clear();

    getApiErrorMessage.mockReturnValue("Login failed.");
    getValidationErrors.mockReturnValue({});
  });

  // Test 1: Display login form
  it("displays login form", () => {
    render(<Login />);

    expect(
      screen.getByRole("heading", { name: "authPage.welcomeBack" }),
    ).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText("authPage.emailPlaceholder"),
    ).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText("authPage.passwordPlaceholder"),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "authPage.login" }),
    ).toBeInTheDocument();
  });

  // Test 2: Empty field validation
  it("shows validation errors when fields are empty", async () => {
    render(<Login />);

    fireEvent.click(
      screen.getByRole("button", { name: "authPage.login" }),
    );

    expect(await screen.findByText("Email is required."))
      .toBeInTheDocument();

    expect(screen.getByText("Password is required."))
      .toBeInTheDocument();

    expect(loginUser).not.toHaveBeenCalled();
  });

  // Test 3: Invalid email validation
  it("shows error for invalid email", async () => {
    render(<Login />);

    fireEvent.change(
      screen.getByPlaceholderText("authPage.emailPlaceholder"),
      { target: { value: "invalid-email" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.passwordPlaceholder"),
      { target: { value: "password123" } },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "authPage.login" }),
    );

    expect(
      await screen.findByText("Please enter a valid email address."),
    ).toBeInTheDocument();

    expect(loginUser).not.toHaveBeenCalled();
  });

  // Test 4: Successful login
  it("logs in successfully and redirects normal users", async () => {
    loginUser.mockResolvedValue({
      data: {
        data: {
          token: "test-token",
          user: {
            id: 1,
            name: "Rahul",
            is_admin: false,
          },
        },
      },
    });

    render(<Login />);

    fireEvent.change(
      screen.getByPlaceholderText("authPage.emailPlaceholder"),
      { target: { value: "rahul@gmail.com" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.passwordPlaceholder"),
      { target: { value: "password123" } },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "authPage.login" }),
    );

    await waitFor(() => {
      expect(localStorage.getItem("auth_token")).toBe("test-token");

      expect(localStorage.getItem("auth_user")).not.toBeNull();

      expect(mockNavigate).toHaveBeenCalledWith("/cart");
    });
  });

  // Test 5: API error
  it("displays API login error", async () => {
    loginUser.mockRejectedValue(new Error("Invalid credentials"));

    getApiErrorMessage.mockReturnValue("Invalid credentials");

    render(<Login />);

    fireEvent.change(
      screen.getByPlaceholderText("authPage.emailPlaceholder"),
      { target: { value: "rahul@gmail.com" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.passwordPlaceholder"),
      { target: { value: "wrong-password" } },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "authPage.login" }),
    );

    expect(await screen.findByText("Invalid credentials"))
      .toBeInTheDocument();
  });

  // Test 6: Admin authorization
  it("prevents normal users from accessing Admin App", async () => {
    loginUser.mockResolvedValue({
      data: {
        data: {
          token: "test-token",
          user: {
            id: 1,
            name: "Rahul",
            is_admin: false,
          },
        },
      },
    });

    render(<Login isAdmin={true} />);

    fireEvent.change(
      screen.getByPlaceholderText("authPage.emailPlaceholder"),
      { target: { value: "rahul@gmail.com" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.passwordPlaceholder"),
      { target: { value: "password123" } },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "authPage.login" }),
    );

    expect(
      await screen.findByText(
        "You are not authorized to access the admin panel.",
      ),
    ).toBeInTheDocument();

    expect(localStorage.getItem("auth_token")).toBeNull();

    expect(mockNavigate).not.toHaveBeenCalled();
  });

  // Test 7: Laravel validation errors
  it("displays Laravel validation errors", async () => {
    loginUser.mockRejectedValue(new Error("Validation failed"));

    getValidationErrors.mockReturnValue({
      email: ["The email field is required."],
      password: ["The password field is required."],
    });

    render(<Login />);

    fireEvent.change(
      screen.getByPlaceholderText("authPage.emailPlaceholder"),
      { target: { value: "rahul@gmail.com" } },
    );

    fireEvent.change(
      screen.getByPlaceholderText("authPage.passwordPlaceholder"),
      { target: { value: "password123" } },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "authPage.login" }),
    );

    expect(
      await screen.findByText("The email field is required."),
    ).toBeInTheDocument();

    expect(
      screen.getByText("The password field is required."),
    ).toBeInTheDocument();
  });
});
