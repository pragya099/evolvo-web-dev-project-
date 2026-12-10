
function Checkout() {
  return (
    <section className="checkout-page">
      <div className="page-heading">
        <p className="section-label">ALMOST THERE</p>
        <h1>Checkout</h1>
        <p>Complete your details to continue with your order.</p>
      </div>

      <div className="checkout-container">
        <form className="checkout-form">
          <h2>Delivery Information</h2>

          <label htmlFor="fullName">Full Name</label>
          <input
            type="text"
            id="fullName"
            placeholder="Enter your full name"
            required
          />

          <label htmlFor="email">Email Address</label>
          <input
            type="email"
            id="email"
            placeholder="Enter your email"
            required
          />

          <label htmlFor="phone">Phone Number</label>
          <input
            type="tel"
            id="phone"
            placeholder="Enter your phone number"
            required
          />

          <label htmlFor="address">Delivery Address</label>
          <textarea
            id="address"
            placeholder="Enter your complete address"
            rows="4"
            required
          />

          <label htmlFor="pincode">PIN Code</label>
          <input
            type="text"
            id="pincode"
            placeholder="Enter PIN code"
            required
          />

          <button type="submit">Place Order</button>
        </form>

        <div className="checkout-summary">
          <h2>Order Summary</h2>
          <p>Your selected products will appear here.</p>
          <div className="summary-total">
            <span>Total Amount</span>
            <strong>₹0</strong>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Checkout
