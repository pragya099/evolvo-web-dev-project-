import { useState } from 'react'

function MyResale() {
  const [resaleProducts, setResaleProducts] = useState([
    {
      id: 1,
      name: 'Wireless Headphones',
      originalPrice: 1499,
      resalePrice: 900,
      emoji: '🎧',
      condition: 'Good',
      status: 'Available',
    },
    {
      id: 2,
      name: 'Minimal Desk Lamp',
      originalPrice: 899,
      resalePrice: 500,
      emoji: '💡',
      condition: 'Like New',
      status: 'Under Review',
    },
  ])

  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [formData, setFormData] = useState({
    name: '',
    originalPrice: '',
    resalePrice: '',
    condition: 'Good',
  })

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))

    setError('')
    setSuccess('')
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    const original = Number(formData.originalPrice)
    const resale = Number(formData.resalePrice)

    if (!formData.name.trim()) {
      setError('Please enter the product name.')
      return
    }

    if (original <= 0 || resale <= 0) {
      setError('Please enter valid product prices.')
      return
    }

    if (resale >= original) {
      setError('Resale price should be lower than original price.')
      return
    }

    const newProduct = {
      id: Date.now(),
      name: formData.name.trim(),
      originalPrice: original,
      resalePrice: resale,
      emoji: '📦',
      condition: formData.condition,
      status: 'Under Review',
    }

    setResaleProducts((previous) => [
      newProduct,
      ...previous,
    ])

    setFormData({
      name: '',
      originalPrice: '',
      resalePrice: '',
      condition: 'Good',
    })

    setShowForm(false)
    setError('')
    setSuccess('Your product has been submitted for review!')
  }

  const handleCancel = () => {
    setShowForm(false)
    setError('')
    setFormData({
      name: '',
      originalPrice: '',
      resalePrice: '',
      condition: 'Good',
    })
  }

  return (
    <section className="resale-page">
      <div className="page-heading">
        <p className="section-label">GIVE PRODUCTS A SECOND LIFE</p>
        <h1>My Resale</h1>
        <p>Resell your previously purchased products on EVOLVO.</p>
      </div>

      <div className="resale-info">
        <h2>Continue the Product Lifecycle ♻️</h2>
        <p>
          Your shopping journey doesn't end after buying.
          List eligible products for resale and let someone
          else enjoy them.
        </p>
      </div>

      <div className="resale-summary">
        <div>
          <span>Total Listings</span>
          <h2>{resaleProducts.length}</h2>
        </div>

        <div>
          <span>Available</span>
          <h2>
            {resaleProducts.filter(
              (product) => product.status === 'Available'
            ).length}
          </h2>
        </div>

        <div>
          <span>Under Review</span>
          <h2>
            {resaleProducts.filter(
              (product) => product.status === 'Under Review'
            ).length}
          </h2>
        </div>
      </div>

      {success && (
        <p className="form-message success">{success}</p>
      )}

      {showForm && (
        <form className="resale-form" onSubmit={handleSubmit}>
          <h2>List a Product</h2>

          <label>Product Name</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Enter product name"
          />

          <label>Original Purchase Price (₹)</label>
          <input
            type="number"
            name="originalPrice"
            min="1"
            value={formData.originalPrice}
            onChange={handleChange}
            placeholder="Enter original price"
          />

          <label>Expected Resale Price (₹)</label>
          <input
            type="number"
            name="resalePrice"
            min="1"
            value={formData.resalePrice}
            onChange={handleChange}
            placeholder="Enter resale price"
          />

          <label>Product Condition</label>
          <select
            name="condition"
            value={formData.condition}
            onChange={handleChange}
          >
            <option value="Like New">Like New</option>
            <option value="Good">Good</option>
            <option value="Fair">Fair</option>
          </select>

          {error && (
            <p className="form-error">{error}</p>
          )}

          <div className="resale-form-actions">
            <button type="submit" className="list-product-btn">
              Submit Listing
            </button>

            <button
              type="button"
              className="resale-cancel-btn"
              onClick={handleCancel}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="resale-heading">
        <h2>Your Resale Listings</h2>

        {!showForm && (
          <button
            className="list-product-btn"
            onClick={() => {
              setShowForm(true)
              setSuccess('')
            }}
          >
            + List a Product for Resale
          </button>
        )}
      </div>

      <div className="resale-list">
        {resaleProducts.map((product) => (
          <div className="resale-card" key={product.id}>
            <div className="resale-image">
              {product.emoji}
            </div>

            <div className="resale-details">
              <h3>{product.name}</h3>

              <p>
                Original Price: ₹
                {product.originalPrice.toLocaleString('en-IN')}
              </p>

              <p>
                Resale Price: ₹
                {product.resalePrice.toLocaleString('en-IN')}
              </p>

              <p>Condition: {product.condition}</p>

              <span
                className={`resale-status ${
                  product.status === 'Available'
                    ? 'available'
                    : 'review'
                }`}
              >
                {product.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export default MyResale