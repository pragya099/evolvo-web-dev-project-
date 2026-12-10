
import { useState } from 'react'

function Login({ onNavigate }) {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })

  const [errors, setErrors] = useState({})
  const [successMessage, setSuccessMessage] = useState('')

  // Handle input changes
  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }))

    setErrors((previousErrors) => ({
      ...previousErrors,
      [name]: '',
    }))

    setSuccessMessage('')
  }

  // Validate login form
  const validateForm = () => {
    const newErrors = {}

    const emailRegex =
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/

    if (!emailRegex.test(formData.email.trim())) {
      newErrors.email = 'Please enter a valid email address.'
    }

    if (!formData.password) {
      newErrors.password = 'Password is required.'
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must contain at least 8 characters.'
    }

    setErrors(newErrors)

    return Object.keys(newErrors).length === 0
  }

  // Handle form submission
  const handleSubmit = (event) => {
    event.preventDefault()

    if (validateForm()) {
      setSuccessMessage(
        'Input validation successful! Actual login will be available after backend integration.'
      )
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-container">

        <div className="auth-header">
          <h1>Welcome Back</h1>
          <p>Sign in to continue your EVOLVO journey.</p>
        </div>

        <form
          className="auth-form"
          onSubmit={handleSubmit}
          noValidate
        >

          {/* Email */}
          <label htmlFor="login-email">
            Email Address
          </label>

          <input
            type="email"
            id="login-email"
            name="email"
            placeholder="Enter your email"
            value={formData.email}
            onChange={handleChange}
            required
          />

          {errors.email && (
            <small className="form-error">
              {errors.email}
            </small>
          )}

          {/* Password */}
          <label htmlFor="login-password">
            Password
          </label>

          <input
            type="password"
            id="login-password"
            name="password"
            placeholder="Enter your password"
            value={formData.password}
            onChange={handleChange}
            required
          />

          {errors.password && (
            <small className="form-error">
              {errors.password}
            </small>
          )}

          {/* Success Message */}
          {successMessage && (
            <p className="form-message success">
              {successMessage}
            </p>
          )}

          <button type="submit">
            Login
          </button>

        </form>

        {/* Registration Navigation */}
        <p className="auth-switch">
          Don't have an account?{' '}

          <a
            href="/signup"
            onClick={(event) => onNavigate(event, 'signup')}
          >
            Create Account
          </a>
        </p>

      </div>
    </section>
  )
}

export default Login
