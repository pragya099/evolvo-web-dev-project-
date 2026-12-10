
import { useState } from 'react'

function Signup({ onNavigate }) {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
  })

  const [errors, setErrors] = useState({})

  const [successMessage, setSuccessMessage] = useState('')

  // Validate individual form fields
  const validateForm = () => {
    const newErrors = {}

    // Name validation: only letters and spaces
    const nameRegex = /^[A-Za-z]+(?:[ ]+[A-Za-z]+)*$/

    if (!nameRegex.test(formData.fullName.trim())) {
      newErrors.fullName =
        'Name should contain only letters and spaces.'
    }

    // Email validation
    const emailRegex =
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/

    if (!emailRegex.test(formData.email.trim())) {
      newErrors.email = 'Please enter a valid email address.'
    }

    // Mobile validation
    const mobileRegex = /^[6-9]\d{9}$/

    if (!mobileRegex.test(formData.mobile)) {
      newErrors.mobile =
        'Enter a valid 10-digit mobile number.'
    }

    // Password validation
    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/

    if (!passwordRegex.test(formData.password)) {
      newErrors.password =
        'Password must have 8 characters, uppercase, lowercase, number and special character.'
    }

    // Confirm password validation
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword =
        'Passwords do not match.'
    }

    setErrors(newErrors)

    return Object.keys(newErrors).length === 0
  }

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

  // Handle registration form submission
  const handleSubmit = (event) => {
    event.preventDefault()

    if (validateForm()) {
      setSuccessMessage(
        'Registration details validated successfully! Backend integration will be added later.'
      )

      console.log('Registration form validated:', {
        fullName: formData.fullName,
        email: formData.email,
        mobile: formData.mobile,
      })
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-container">

        {/* Registration Header */}
        <div className="auth-header">
          <h1>Create Your Account</h1>
          <p>
            Join EVOLVO and start your smarter shopping journey.
          </p>
        </div>

        {/* Registration Form */}
        <form
          className="auth-form"
          onSubmit={handleSubmit}
          noValidate
        >

          {/* Full Name */}
          <label htmlFor="fullName">Full Name</label>

          <input
            type="text"
            id="fullName"
            name="fullName"
            placeholder="Enter your full name"
            value={formData.fullName}
            onChange={handleChange}
            required
          />

          {errors.fullName && (
            <small className="form-error">
              {errors.fullName}
            </small>
          )}

          {/* Email */}
          <label htmlFor="email">Email Address</label>

          <input
            type="email"
            id="email"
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

          {/* Mobile Number */}
          <label htmlFor="mobile">Mobile Number</label>

          <input
            type="tel"
            id="mobile"
            name="mobile"
            placeholder="Enter your 10-digit mobile number"
            value={formData.mobile}
            onChange={(event) => {
              const value = event.target.value
                .replace(/\D/g, '')
                .slice(0, 10)

              handleChange({
                target: {
                  name: 'mobile',
                  value,
                },
              })
            }}
            maxLength="10"
            required
          />

          {errors.mobile && (
            <small className="form-error">
              {errors.mobile}
            </small>
          )}

          {/* Password */}
          <label htmlFor="password">Password</label>

          <input
            type="password"
            id="password"
            name="password"
            placeholder="Create a password"
            value={formData.password}
            onChange={handleChange}
            required
          />

          {errors.password && (
            <small className="form-error">
              {errors.password}
            </small>
          )}

          {/* Confirm Password */}
          <label htmlFor="confirmPassword">
            Confirm Password
          </label>

          <input
            type="password"
            id="confirmPassword"
            name="confirmPassword"
            placeholder="Confirm your password"
            value={formData.confirmPassword}
            onChange={handleChange}
            required
          />

          {errors.confirmPassword && (
            <small className="form-error">
              {errors.confirmPassword}
            </small>
          )}

          {/* Success Message */}
          {successMessage && (
            <p className="form-message success">
              {successMessage}
            </p>
          )}

          {/* Submit Button */}
          <button type="submit">
            Create Account
          </button>

        </form>

        {/* Login Navigation */}
        <p className="auth-switch">
          Already have an account?{' '}

          <a
            href="/login"
            onClick={(event) => onNavigate(event, 'login')}
          >
            Login
          </a>
        </p>

      </div>
    </section>
  )
}

export default Signup