import { StarIcon } from "./Icons";

export function Stars({ value = 0, size = 16, count }) {
  const rounded = Math.round(value);
  return (
    <span className="stars" role="img" aria-label={`Rated ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon key={n} size={size} className={n <= rounded ? "on" : ""} fill={n <= rounded ? "currentColor" : "none"} />
      ))}
      {count !== undefined && <small>({count})</small>}
    </span>
  );
}

export function StarInput({ value, onChange }) {
  return (
    <div className="star-input" role="radiogroup" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          className={n <= value ? "on" : ""}
          onClick={() => onChange(n)}
        >
          <StarIcon size={26} fill={n <= value ? "currentColor" : "none"} />
        </button>
      ))}
    </div>
  );
}
