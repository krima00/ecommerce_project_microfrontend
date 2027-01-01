import { Component } from "react";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);

    this.state = {
      hasError: false,
      error: null,
    };
  }

  // Runs when a child component throws an error
  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error: error,
    };
  }

  // Logs error details for debugging
  componentDidCatch(error, errorInfo) {
    console.error("Application Error:", error);
    console.error("Component Stack:", errorInfo.componentStack);
  }

  // Reload application
  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
          <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
            <h1 className="mb-3 text-2xl font-bold text-red-600">
              Something went wrong!
            </h1>

            <p className="mb-6 text-gray-600">
              An unexpected error occurred. Please try again.
            </p>

            <button
              onClick={this.handleReload}
              className="rounded-lg bg-violet-700 px-6 py-3 font-semibold text-white hover:bg-violet-800"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
