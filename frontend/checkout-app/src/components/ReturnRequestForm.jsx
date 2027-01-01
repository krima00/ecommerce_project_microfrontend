import { useState } from "react";

const API_URL = "http://127.0.0.1:8000/api";

export default function ReturnRequestForm({ order }) {
  const [reason, setReason] = useState("");
  const [quantities, setQuantities] = useState({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // Only delivered orders can be returned
  if (order.status !== "delivered") {
    return null;
  }

  const handleQuantityChange = (itemId, value) => {
    setQuantities({
      ...quantities,
      [itemId]: value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const items = Object.entries(quantities)
      .filter(([_, quantity]) => Number(quantity) > 0)
      .map(([order_item_id, quantity]) => ({
        order_item_id: Number(order_item_id),
        quantity: Number(quantity),
      }));

    if (!items.length) {
      setMessage("Please select at least one product.");
      return;
    }

    if (!reason.trim()) {
      setMessage("Please enter a return reason.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const response = await fetch(
        `${API_URL}/orders/${order.id}/return-requests`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          },
          body: JSON.stringify({
            reason,
            items,
          }),
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to submit return request.");
      }

      setMessage("Return request submitted successfully!");
      setReason("");
      setQuantities({});
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6">
      <h2 className="mb-4 text-xl font-semibold text-gray-800">
        Request Product Return
      </h2>

      <form onSubmit={handleSubmit}>
        <div className="space-y-4">
          {order.items?.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 border-b pb-4"
            >
              <div>
                <h3 className="font-medium text-gray-800">
                  {item.product_name}
                </h3>

                <p className="text-sm text-gray-500">
                  Purchased quantity: {item.quantity}
                </p>
              </div>

              <div>
                <label className="mb-1 block text-sm">Return quantity</label>

                <input
                  type="number"
                  min="0"
                  max={item.quantity}
                  value={quantities[item.id] || ""}
                  onChange={(e) =>
                    handleQuantityChange(item.id, e.target.value)
                  }
                  className="w-24 rounded-lg border px-3 py-2"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5">
          <label className="mb-2 block font-medium">Return Reason</label>

          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows="3"
            placeholder="Why do you want to return these products?"
            className="w-full rounded-lg border p-3"
          />
        </div>

        {message && <p className="mt-4 text-sm text-indigo-600">{message}</p>}

        <button
          type="submit"
          disabled={loading}
          className="mt-5 rounded-lg bg-indigo-600 px-5 py-2.5 text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? "Submitting..." : "Submit Return Request"}
        </button>
      </form>
    </div>
  );
}
