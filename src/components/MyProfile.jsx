
import { useState } from 'react'

function MyProfile() {
  const [user, setUser] = useState({
    name: 'EVOLVO User',
    email: 'user@example.com',
    phone: '',
  })

  const [formData, setFormData] = useState(user)
  const [isEditing, setIsEditing] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))

    setError('')
    setMessage('')
  }

  const handleEdit = () => {
    setFormData(user)
    setIsEditing(true)
    setMessage('')
    setError('')
  }

  const handleCancel = () => {
    setFormData(user)
    setIsEditing(false)
    setError('')
    setMessage('')
  }

  const handleSave = (event) => {
    event.preventDefault()

    const emailRegex =
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/

    const phoneRegex = /^[6-9]\d{9}$/

    if (!formData.name.trim()) {
      setError('Please enter your full name.')
      return
    }

    if (!emailRegex.test(formData.email.trim())) {
      setError('Please enter a valid email address.')
      return
    }

    if (!phoneRegex.test(formData.phone)) {
      setError('Please enter a valid 10-digit mobile number.')
      return
    }

    setUser(formData)
    setIsEditing(false)
    setError('')
    setMessage('Profile updated successfully!')
  }

  return (
    <section className="profile-page">
      <div className="page-heading">
        <p className="section-label">ACCOUNT SETTINGS</p>
        <h1>My Profile</h1>
        <p>Manage your personal information.</p>
      </div>

      <div className="profile-card">
        <div className="profile-avatar">👤</div>

        <h2>{user.name}</h2>
        <p>{user.email}</p>

        {isEditing ? (
          <form className="profile-form" onSubmit={handleSave}>
            <label>Full Name</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter your full name"
            />

            <label>Email Address</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter your email"
            />

            <label>Phone Number</label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={(event) =>
                handleChange({
                  target: {
                    name: 'phone',
                    value: event.target.value.replace(/\D/g, '').slice(0, 10),
                  },
                })
              }
              placeholder="Enter 10-digit mobile number"
            />

            {error && <p className="form-error">{error}</p>}

            <div className="profile-actions">
              <button type="submit" className="edit-profile-btn">
                Save Changes
              </button>

              <button
                type="button"
                className="cancel-profile-btn"
                onClick={handleCancel}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="profile-details">
              <div>
                <span>Full Name</span>
                <strong>{user.name}</strong>
              </div>

              <div>
                <span>Email Address</span>
                <strong>{user.email}</strong>
              </div>

              <div>
                <span>Phone Number</span>
                <strong>{user.phone || 'Not added'}</strong>
              </div>
            </div>

            <button
              className="edit-profile-btn"
              onClick={handleEdit}
            >
              Edit Profile
            </button>
          </>
        )}

        {message && (
          <p className="form-message success">{message}</p>
        )}
      </div>
    </section>
  )
}

export default MyProfile
