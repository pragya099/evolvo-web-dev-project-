import { useState } from "react";

const orders = [
  {
    id: "EVO1001",
    product: "Wireless Headphones",
    price: 1499,
    orderDate: "05 Dec 2026",
    expectedDelivery: "12 Dec 2026",
    status: "Shipped",
    currentStep: 2,
  },
  {
    id: "EVO1002",
    product: "Minimal Desk Lamp",
    price: 899,
    orderDate: "07 Dec 2026",
    expectedDelivery: "14 Dec 2026",
    status: "Processing",
    currentStep: 1,
  },
];

const trackingSteps = [
  "Order Placed",
  "Processing",
  "Shipped",
  "Out for Delivery",
  "Delivered",
];

function OrderTracking() {
  const [selectedOrder, setSelectedOrder] = useState(orders[0]);

  return (
    <section className="order-tracking">
      <div className="tracking-heading">
        <span>EVOLVO ORDERS</span>
        <h1>Track Your Order</h1>
        <p>Stay updated on your order's journey.</p>
      </div>

      <div className="tracking-container">
        <div className="tracking-order-list">
          <h3>Your Orders</h3>

          {orders.map((order) => (
            <button
              key={order.id}
              className={`tracking-order-item ${
                selectedOrder.id === order.id ? "active" : ""
              }`}
              onClick={() => setSelectedOrder(order)}
            >
              <strong>{order.product}</strong>
              <span>Order ID: {order.id}</span>
              <span>₹{order.price}</span>
            </button>
          ))}
        </div>

        <div className="tracking-details">
          <div className="tracking-product-info">
            <div>
              <span>ORDER ID</span>
              <h3>{selectedOrder.id}</h3>
            </div>

            <div>
              <span>ORDER DATE</span>
              <h3>{selectedOrder.orderDate}</h3>
            </div>
          </div>

          <div className="tracking-delivery">
            <span>EXPECTED DELIVERY</span>
            <h2>{selectedOrder.expectedDelivery}</h2>
            <p>
              Current Status: <strong>{selectedOrder.status}</strong>
            </p>
          </div>

          <div className="tracking-timeline">
            <h3>Order Progress</h3>

            {trackingSteps.map((step, index) => {
              const completed = index < selectedOrder.currentStep;
              const current = index === selectedOrder.currentStep;

              return (
                <div className="timeline-step" key={step}>
                  <div
                    className={`timeline-circle ${
                      completed ? "completed" : ""
                    } ${current ? "current" : ""}`}
                  >
                    {completed ? "✓" : index + 1}
                  </div>

                  <div className="timeline-text">
                    <strong>{step}</strong>
                    {current && <span>Current Status</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export default OrderTracking;