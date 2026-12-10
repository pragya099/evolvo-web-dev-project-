import { useState } from 'react'

function MyOrders() {
  const [expandedOrder, setExpandedOrder] = useState(null)

  // Temporary demo order data
  const orders = [
    {
      id: 'EVO1001',
      name: 'Wireless Headphones',
      price: 1499,
      quantity: 1,
      emoji: '🎧',
      status: 'Delivered',
      date: '05 December 2026',
      payment: 'Paid',
    },
    {
      id: 'EVO1002',
      name: 'Minimal Desk Lamp',
      price: 899,
      quantity: 1,
      emoji: '💡',
      status: 'Processing',
      date: '07 December 2026',
      payment: 'Paid',
    },
  ]

  const toggleDetails = (orderId) => {
    setExpandedOrder(
      expandedOrder === orderId ? null : orderId
    )
  }

  return (
    <section className="orders-page">
      <div className="page-heading">
        <p className="section-label">YOUR PURCHASES</p>
        <h1>My Orders</h1>
        <p>Track your purchases and manage your product journey.</p>
      </div>

      <div className="orders-summary">
        <div>
          <span>Total Orders</span>
          <h2>{orders.length}</h2>
        </div>

        <div>
          <span>Delivered</span>
          <h2>
            {orders.filter((order) => order.status === 'Delivered').length}
          </h2>
        </div>

        <div>
          <span>Processing</span>
          <h2>
            {orders.filter((order) => order.status === 'Processing').length}
          </h2>
        </div>
      </div>

      <div className="orders-list">
        {orders.map((order) => (
          <div className="order-card" key={order.id}>
            <div className="order-image">{order.emoji}</div>

            <div className="order-info">
              <p className="order-id">Order ID: {order.id}</p>

              <h3>{order.name}</h3>

              <strong>
                ₹{order.price.toLocaleString('en-IN')}
              </strong>

              <p className="order-date">
                Ordered on: {order.date}
              </p>
            </div>

            <div className="order-actions">
              <span
                className={`order-status ${order.status.toLowerCase()}`}
              >
                {order.status}
              </span>

              <button
                className="order-details-btn"
                onClick={() => toggleDetails(order.id)}
              >
                {expandedOrder === order.id
                  ? 'Hide Details ↑'
                  : 'View Details →'}
              </button>
            </div>

            {expandedOrder === order.id && (
              <div className="order-expanded">
                <h4>Order Details</h4>

                <div>
                  <span>Order ID</span>
                  <strong>{order.id}</strong>
                </div>

                <div>
                  <span>Product</span>
                  <strong>{order.name}</strong>
                </div>

                <div>
                  <span>Quantity</span>
                  <strong>{order.quantity}</strong>
                </div>

                <div>
                  <span>Payment Status</span>
                  <strong>{order.payment}</strong>
                </div>

                <div>
                  <span>Total Amount</span>
                  <strong>
                    ₹{order.price.toLocaleString('en-IN')}
                  </strong>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

export default MyOrders