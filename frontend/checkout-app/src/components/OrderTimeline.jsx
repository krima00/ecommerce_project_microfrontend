
const ORDER_STEPS = [
  {
    status: "pending",
    title: "Order Placed",
    description: "Your order has been placed successfully.",
  },
  {
    status: "confirmed",
    title: "Order Confirmed",
    description: "Your order has been confirmed.",
  },
  {
    status: "processing",
    title: "Processing",
    description: "Your order is being prepared.",
  },
  {
    status: "shipped",
    title: "Shipped",
    description: "Your order is on its way.",
  },
  {
    status: "delivered",
    title: "Delivered",
    description: "Your order has been delivered successfully.",
  },
];

function OrderTimeline({ order }) {
  if (!order) return null;

  const currentIndex = ORDER_STEPS.findIndex(
    (step) => step.status === order.status
  );

  // Handle cancelled orders
  if (order.status === "cancelled") {
    return (
      <section className="mt-6 rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-gray-900">
          Order Timeline
        </h2>

        <div className="mt-5 flex items-center gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-lg font-bold text-red-600">
            ✕
          </div>

          <div>
            <h3 className="font-semibold text-red-700">
              Order Cancelled
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              This order has been cancelled.
            </p>
          </div>
        </div>
      </section>
    );
  }

  // Handle unknown status
  if (currentIndex === -1) {
    return (
      <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-gray-900">
          Order Timeline
        </h2>

        <p className="mt-3 text-sm text-gray-500">
          Current order status: {order.status}
        </p>
      </section>
    );
  }

  return (
    <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-gray-900">
        Order Timeline
      </h2>

      <p className="mt-1 text-sm text-gray-500">
        Track the progress of your order.
      </p>

      <div className="mt-6">
        {ORDER_STEPS.map((step, index) => {
          const completed = index <= currentIndex;
          const current = index === currentIndex;

          return (
            <div
              key={step.status}
              className="relative flex gap-4 pb-8 last:pb-0"
            >
              {/* Timeline vertical line */}
              {index !== ORDER_STEPS.length - 1 && (
                <div
                  className={`absolute left-4 top-9 h-full w-0.5 ${
                    index < currentIndex
                      ? "bg-green-500"
                      : "bg-gray-200"
                  }`}
                />
              )}

              {/* Status circle */}
              <div
                className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  completed
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-100 text-gray-400"
                }`}
              >
                {completed ? "✓" : index + 1}
              </div>

              {/* Status information */}
              <div className="flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3
                    className={`font-semibold ${
                      completed
                        ? "text-gray-900"
                        : "text-gray-400"
                    }`}
                  >
                    {step.title}
                  </h3>

                  {current && (
                    <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700">
                      Current Status
                    </span>
                  )}

                  {completed && !current && (
                    <span className="text-xs font-semibold text-green-600">
                      Completed
                    </span>
                  )}
                </div>

                <p className="mt-1 text-sm text-gray-500">
                  {step.description}
                </p>

                {/* Order placed date */}
                {index === 0 && order.created_at && (
                  <p className="mt-1 text-xs text-gray-400">
                    Ordered on:{" "}
                    {new Date(order.created_at).toLocaleDateString(
                      "en-IN"
                    )}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default OrderTimeline;
