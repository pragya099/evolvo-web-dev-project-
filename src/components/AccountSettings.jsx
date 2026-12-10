import { useState } from 'react'

function AccountSettings() {
  const [settings, setSettings] = useState({
    orderUpdates: true,
    resaleUpdates: true,
    promotionalEmails: false,
    profileVisibility: true,
  })

  const [message, setMessage] = useState('')

  const handleToggle = (event) => {
    const { name, checked } = event.target

    setSettings((previous) => ({
      ...previous,
      [name]: checked,
    }))

    setMessage('')
  }

  const handleSave = () => {
    // Temporary frontend save
    setMessage('Your preferences have been saved successfully!')
  }

  return (
    <section className="settings-page">
      <div className="page-heading">
        <p className="section-label">PERSONALIZE YOUR EXPERIENCE</p>
        <h1>Account Settings</h1>
        <p>Manage your notifications and privacy preferences.</p>
      </div>

      <div className="settings-container">

        <div className="settings-card">
          <h2>Notification Preferences</h2>
          <p>Choose which updates you want to receive.</p>

          <div className="setting-option">
            <div>
              <h3>Order Updates</h3>
              <p>Receive updates about your purchases.</p>
            </div>

            <input
              type="checkbox"
              name="orderUpdates"
              checked={settings.orderUpdates}
              onChange={handleToggle}
            />
          </div>

          <div className="setting-option">
            <div>
              <h3>Resale Updates</h3>
              <p>Get notified about your resale listings.</p>
            </div>

            <input
              type="checkbox"
              name="resaleUpdates"
              checked={settings.resaleUpdates}
              onChange={handleToggle}
            />
          </div>

          <div className="setting-option">
            <div>
              <h3>Promotional Emails</h3>
              <p>Receive offers and updates from EVOLVO.</p>
            </div>

            <input
              type="checkbox"
              name="promotionalEmails"
              checked={settings.promotionalEmails}
              onChange={handleToggle}
            />
          </div>
        </div>

        <div className="settings-card">
          <h2>Privacy Settings</h2>
          <p>Manage how your profile is displayed.</p>

          <div className="setting-option">
            <div>
              <h3>Profile Visibility</h3>
              <p>Allow your profile to be visible to other users.</p>
            </div>

            <input
              type="checkbox"
              name="profileVisibility"
              checked={settings.profileVisibility}
              onChange={handleToggle}
            />
          </div>
        </div>

        <button
          className="save-settings-btn"
          onClick={handleSave}
        >
          Save Preferences
        </button>

        {message && (
          <p className="form-message success">{message}</p>
        )}

      </div>
    </section>
  )
}

export default AccountSettings