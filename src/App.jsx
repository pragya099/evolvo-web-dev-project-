import { Suspense, lazy, useEffect } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import './App.css'

import Navbar from './components/Navbar'
import Footer from './components/Footer'
import CartPanel from './components/CartPanel'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './components/Home'
import Login from './components/Login'
import SignUp from './components/SignUp'
import { FullPageSpinner } from './components/ui/States'

// Less-visited pages are loaded on demand to keep the first load fast
const ProductListing = lazy(() => import('./components/ProductListing'))
const ProductDetails = lazy(() => import('./components/ProductDetails'))
const ResaleMarketplace = lazy(() => import('./components/ResaleMarketplace'))
const AIAssistent = lazy(() => import('./components/AIAssistent'))
const About = lazy(() => import('./components/About'))
const Wishlist = lazy(() => import('./components/WishList'))
const CheckoutPage = lazy(() => import('./components/CheckoutPage'))
const MyOrders = lazy(() => import('./components/MyOrders'))
const OrderTracking = lazy(() => import('./components/OrderTracking'))
const MyResale = lazy(() => import('./components/MyResale'))
const MyAccount = lazy(() => import('./components/MyAccount'))
const AccountSettings = lazy(() => import('./components/AccountSettings'))
const Notifications = lazy(() => import('./components/Notifications'))
const AdminPanel = lazy(() => import('./components/AdminPanel'))

function ScrollManager() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' })
    } else {
      window.scrollTo(0, 0)
    }
  }, [pathname, hash])

  return null
}

function NotFound() {
  return (
    <div className="page narrow">
      <div className="state-box">
        <div className="state-icon" aria-hidden="true">🧭</div>
        <h1>Page not found</h1>
        <p>The page you’re looking for doesn’t exist or has moved.</p>
        <Link to="/" className="btn btn-primary">Back to home</Link>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <div className="app-shell">
      <a href="#main" className="skip-link">Skip to content</a>
      <ScrollManager />
      <Navbar />
      <CartPanel />

      <main id="main">
        <Suspense fallback={<FullPageSpinner />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<ProductListing />} />
            <Route path="/products/:id" element={<ProductDetails />} />
            <Route path="/marketplace" element={<ResaleMarketplace />} />
            <Route path="/assistant" element={<AIAssistent />} />
            <Route path="/about" element={<About />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignUp />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/orders" element={<MyOrders />} />
              <Route path="/orders/:id/track" element={<OrderTracking />} />
              <Route path="/my-resale" element={<MyResale />} />
              <Route path="/account" element={<MyAccount />} />
              <Route path="/settings" element={<AccountSettings />} />
              <Route path="/notifications" element={<Notifications />} />
            </Route>

            <Route element={<ProtectedRoute adminOnly />}>
              <Route path="/admin" element={<AdminPanel />} />
            </Route>

            <Route path="/profile" element={<Navigate to="/settings" replace />} />
            <Route path="/track" element={<Navigate to="/orders" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>

      <Footer />
    </div>
  )
}
