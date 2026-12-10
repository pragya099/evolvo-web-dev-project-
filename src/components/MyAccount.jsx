function MyAccount({ onNavigate }) {
  const accountSections = [
    {
      title: 'My Profile',
      description: 'View and manage your personal information.',
      icon: '👤',
      page: 'profile',
    },
    {
      title: 'My Orders',
      description: 'Track your purchases and order history.',
      icon: '📦',
      page: 'orders',
    },
    {
      title: 'My Resale',
      description: 'Manage products you want to resell.',
      icon: '♻️',
      page: 'resale',
    },
    {
      title: 'Account Settings',
      description: 'Manage your account preferences.',
      icon: '⚙️',
      page: 'settings',
    },
  ]

  return (
    <section className="account-dashboard">
      <div className="account-welcome">
        <p className="account-label">MY ACCOUNT</p>
        <h1>Welcome to EVOLVO</h1>
        <p>
          Manage your purchases, profile and product lifecycle
          from one place.
        </p>
      </div>

      <div className="account-grid">
        {accountSections.map((section) => (
          <div className="account-card" key={section.page}>
            <div className="account-icon">{section.icon}</div>

            <h2>{section.title}</h2>
            <p>{section.description}</p>

            <button
              onClick={() => onNavigate(null, section.page)}
            >
              Explore →
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}

export default MyAccount