export function Skeleton({ className = "", style }) {
  return <div className={`skeleton ${className}`} style={style} aria-hidden="true" />;
}

export function ProductGridSkeleton({ count = 8 }) {
  return (
    <div className="product-grid" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }, (_, index) => (
        <div className="product-card skeleton-card" key={index}>
          <Skeleton className="sk-media" />
          <div className="product-info">
            <Skeleton className="sk-line short" />
            <Skeleton className="sk-line" />
            <Skeleton className="sk-line medium" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 3 }) {
  return (
    <div className="stack" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="sk-row" />
      ))}
    </div>
  );
}

export function EmptyState({ icon = "🛍️", title, message, action }) {
  return (
    <div className="state-box">
      <div className="state-icon" aria-hidden="true">{icon}</div>
      <h2>{title}</h2>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="state-box state-error" role="alert">
      <div className="state-icon" aria-hidden="true">⚠️</div>
      <h2>We couldn’t load this</h2>
      <p>{error?.message || "Something went wrong. Please try again."}</p>
      {onRetry && (
        <button type="button" className="btn btn-primary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Spinner({ label = "Loading" }) {
  return <span className="spinner" role="status" aria-label={label} />;
}

export function FullPageSpinner() {
  return (
    <div className="page-center">
      <Spinner />
    </div>
  );
}
