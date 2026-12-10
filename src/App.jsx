import { useState } from 'react'
import './App.css'

import products from './data/product.js'

import Navbar from './components/Navbar'
import CartPanel from './components/CartPanel'
import ProductList from './components/ProductList'
import ProductListing from './components/ProductListing'
import CategorySection from './components/CategorySection'
import About from './components/About'
import Login from './components/Login'
import Signup from './components/SignUp'
import AIAssistant from './components/AIAssistent'
import MyOrders from './components/MyOrders'
import MyProfile from './components/MyProfile'
import MyResale from './components/MyResale'
import Checkout from './components/CheckoutPage'
import Footer from './components/Footer'
import MyAccount from './components/MyAccount'
import AccountSettings from './components/AccountSettings'
import ResaleMarketplace from './components/ResaleMarketplace'
import OrderTracking from './components/OrderTracking'
import Wishlist from './components/WishList'

function App() {
  const [currentPage, setCurrentPage] = useState('home')
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [cart, setCart] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [wishlist, setWishlist] = useState([])

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleNavigate = (event, destination) => {
    if (event) event.preventDefault()
    if (!destination) return

    setCartOpen(false)

    if (destination.startsWith('#')) {
      setCurrentPage('home')

      window.setTimeout(() => {
        document.querySelector(destination)?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        })
      }, 100)

      return
    }

    setCurrentPage(destination)
    scrollToTop()
  }

  const handleCategorySelect = (category) => {
    setSelectedCategory(category)
    setSearchTerm('')
    setSearchOpen(false)
    setCurrentPage('products')
    scrollToTop()
  }

  const showAllProducts = () => {
    setSelectedCategory('All')
    setSearchTerm('')
    setSearchOpen(false)
    setCurrentPage('products')
    scrollToTop()
  }

  const showSearchResults = () => {
    setSelectedCategory('All')
    setCurrentPage('products')
    setSearchOpen(false)
    scrollToTop()
  }

  const filteredProducts = products.filter((product) => {
    const searchableText = `${product.name ?? ''} ${product.category ?? ''}`
      .toLowerCase()

    const matchesSearch = searchableText.includes(
      searchTerm.trim().toLowerCase()
    )

    const matchesCategory =
      selectedCategory === 'All' ||
      product.category === selectedCategory

    return matchesSearch && matchesCategory
  })

  const addToCart = (product) => {
    setCart((currentCart) => {
      const existingProduct = currentCart.find(
        (item) => item.id === product.id
      )

      if (existingProduct) {
        return currentCart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }

      return [...currentCart, { ...product, quantity: 1 }]
    })

    setCartOpen(true)
  }

  const increaseQuantity = (productId) => {
    setCart((currentCart) =>
      currentCart.map((item) =>
        item.id === productId
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    )
  }

  const decreaseQuantity = (productId) => {
    setCart((currentCart) =>
      currentCart
        .map((item) =>
          item.id === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    )
  }

  const removeFromCart = (productId) => {
    setCart((currentCart) =>
      currentCart.filter((item) => item.id !== productId)
    )
  }

 const addToWishlist = (product) => {
  setWishlist((currentWishlist) => {
    const alreadyExists = currentWishlist.some(
      (item) => item.id === product.id
    )

    if (alreadyExists) {
      return currentWishlist.filter(
        (item) => item.id !== product.id
      )
    }

    return [...currentWishlist, product]
  })
}

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  )

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  )

  const renderHome = () => (
    <>
      <section className="hero-section" id="home">
        <div className="hero-content">
          <p className="eyebrow">A SMARTER WAY TO SHOP</p>

          <h1>
            Shopping that
            <br />
            <span>evolves with you.</span>
          </h1>

          <p className="hero-description">
            Discover products that fit your needs, your budget, and your
            lifestyle. Let AI help you make smarter shopping decisions.
          </p>

          <div className="hero-actions">
            <button
              type="button"
              className="primary-btn"
              onClick={showAllProducts}
            >
              Explore Products →
            </button>

            <button
              type="button"
              className="secondary-btn"
              onClick={() => handleNavigate(null, 'ai')}
            >
              ✨ Meet Your AI Assistant
            </button>
          </div>

          <div className="hero-note">
            <span>✦</span> Better choices. Smarter shopping.
          </div>
        </div>

        <div className="hero-visual">
          <div className="visual-circle">
            <div className="floating-card card-top">
              ✨ AI-powered recommendations
            </div>

            <div className="shopping-bag">🛍️</div>

            <div className="floating-card card-bottom">
              ✓ Made for your needs
            </div>
          </div>
        </div>
      </section>

      <div id="categories">
        <CategorySection onCategorySelect={handleCategorySelect} />
      </div>

      <section className="products-section" id="products">
        <div className="section-heading">
          <div>
            <p className="eyebrow">OUR COLLECTION</p>
            <h2>Picked for everyday life.</h2>
          </div>

          <button
            type="button"
            className="secondary-btn"
            onClick={showAllProducts}
          >
            View All Products →
          </button>
        </div>

        <ProductList
           products={filteredProducts}
           addToCart={addToCart}
           addToWishlist={addToWishlist}
           wishlist={wishlist}
         />
      </section>

      <section className="ai-section" id="about">
        <div>
          <p className="eyebrow">INTRODUCING EVOLVO AI</p>
          <h2>
            Don&apos;t just shop.
            <br />
            <span>Shop smarter.</span>
          </h2>
        </div>

        <p>
          Tell us what you need and your budget. EVOLVO will help you
          discover suitable products and compare your options, so you can
          make the final decision confidently.
        </p>

        <button
          type="button"
          className="primary-btn"
          onClick={() => handleNavigate(null, 'ai')}
        >
          Discover Smart Shopping →
        </button>
      </section>
    </>
  )

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return renderHome()
      case 'products':
  return (
    <ProductListing
      products={filteredProducts}
      addToCart={addToCart}
      addToWishlist={addToWishlist}
      wishlist={wishlist}
    />
  )
      case 'about':
        return <About />
      case 'login':
        return <Login onNavigate={handleNavigate} />
      case 'signup':
        return <Signup onNavigate={handleNavigate} />
      case 'ai':
        return <AIAssistant />
      case 'account':
        return <MyAccount onNavigate={handleNavigate} />
      case 'profile':
        return <MyProfile />
      case 'orders':
        return <MyOrders />
      case 'tracking':
        return <OrderTracking />
      case 'resale':
        return <MyResale />
      case 'marketplace':
        return <ResaleMarketplace addToCart={addToCart} />
      case 'wishlist':
        return (
          <Wishlist
            wishlist={wishlist}
            setWishlist={setWishlist}
            addToCart={addToCart}
          />
        )
      case 'settings':
        return <AccountSettings />
      case 'checkout':
        return <Checkout cart={cart} cartTotal={cartTotal} />
      default:
        return renderHome()
    }
  }

  return (
    <div className="app">
      <Navbar
        searchOpen={searchOpen}
        setSearchOpen={setSearchOpen}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        cartCount={cartCount}
        setCartOpen={setCartOpen}
        onNavigate={handleNavigate}
      />

      {searchOpen && searchTerm.trim() && (
        <div className="search-results">
          <p>{filteredProducts.length} matching products found</p>
          <button
            type="button"
            className="primary-btn"
            onClick={showSearchResults}
          >
            View Search Results →
          </button>
        </div>
      )}

      <CartPanel
        cart={cart}
        cartCount={cartCount}
        cartTotal={cartTotal}
        cartOpen={cartOpen}
        setCartOpen={setCartOpen}
        increaseQuantity={increaseQuantity}
        decreaseQuantity={decreaseQuantity}
        removeFromCart={removeFromCart}
      />

      <main>{renderPage()}</main>
      <Footer />
    </div>
  )
}

export default App