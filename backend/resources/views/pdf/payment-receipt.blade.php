
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Payment Receipt</title>

    <style>
        body {
            font-family: DejaVu Sans, sans-serif;
            font-size: 12px;
            color: #333;
        }

        .header {
            text-align: center;
            border-bottom: 2px solid #4f46e5;
            padding-bottom: 15px;
        }

        h1 {
            color: #4f46e5;
        }

        .section {
            margin-top: 25px;
        }

        table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 15px;
        }

        th, td {
            border: 1px solid #ddd;
            padding: 10px;
        }

        th {
            background: #f3f4f6;
        }

        .total {
            text-align: right;
            margin-top: 20px;
        }

        .paid {
            color: green;
            font-weight: bold;
        }

        .footer {
            text-align: center;
            margin-top: 40px;
        }
    </style>
</head>

<body>

    <div class="header">
        <h1>PAYMENT RECEIPT</h1>
        <p>Thank you for shopping with us!</p>
    </div>

    <div class="section">
        <h3>Receipt Information</h3>

        <p><strong>Order Number:</strong>
            {{ $order->order_number }}
        </p>

        <p><strong>Payment Date:</strong>
            {{ $payment->updated_at->format('d M Y, h:i A') }}
        </p>

        <p><strong>Payment Method:</strong>
            {{ strtoupper($payment->payment_method) }}
        </p>

        <p><strong>Payment Status:</strong>
            <span class="paid">PAID</span>
        </p>
    </div>

    <div class="section">
        <h3>Customer Information</h3>

        <p><strong>Name:</strong> {{ $customer->name }}</p>
        <p><strong>Email:</strong> {{ $customer->email }}</p>

        <p><strong>Address:</strong>
            {{ $order->delivery_address_line1 }},
            {{ $order->delivery_city }},
            {{ $order->delivery_state }},
            {{ $order->delivery_postal_code }},
            {{ $order->delivery_country }}
        </p>
    </div>

    <div class="section">
        <h3>Purchased Products</h3>

        <table>
            <thead>
                <tr>
                    <th>Product</th>
                    <th>Price</th>
                    <th>Quantity</th>
                    <th>Total</th>
                </tr>
            </thead>

            <tbody>
                @foreach($order->items as $item)
                    <tr>
                        <td>{{ $item->product_name }}</td>
                        <td>₹{{ number_format((float) $item->unit_price, 2) }}</td>
                        <td>{{ $item->quantity }}</td>
                        <td>₹{{ number_format((float) $item->line_total, 2) }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>

    <div class="total">
        <p>Subtotal: ₹{{ number_format((float) $payment->subtotal, 2) }}</p>

        <p>Shipping: ₹{{ number_format((float) $payment->shipping_amount, 2) }}</p>

        <p>Discount: ₹{{ number_format((float) $payment->discount_amount, 2) }}</p>

        <h2>
            Total Paid:
            ₹{{ number_format((float) $payment->total_amount, 2) }}
        </h2>
    </div>

    <div class="footer">
        <p>This is a computer-generated payment receipt.</p>
    </div>

</body>
</html>
