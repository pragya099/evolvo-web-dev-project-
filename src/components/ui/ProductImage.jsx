import { useState } from "react";

// The emoji tile always sits underneath; the photo fades in on top once it has
// loaded. A slow connection or a broken link therefore never shows alt text or
// leaves a hole in the layout.
export default function ProductImage({ src, emoji = "🛍️", alt = "", className = "", loading = "lazy" }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const [loadedSrc, setLoadedSrc] = useState(null);
  const showImage = Boolean(src) && failedSrc !== src;
  const loaded = loadedSrc === src;

  return (
    <div className={`media ${className}`}>
      <span className="media-fallback" role={loaded && showImage ? undefined : "img"} aria-label={loaded && showImage ? undefined : alt || "Product"} aria-hidden={loaded && showImage ? true : undefined}>
        {emoji}
      </span>
      {showImage && (
        <img
          className={loaded ? "loaded" : ""}
          src={src}
          alt={alt}
          loading={loading}
          ref={(node) => {
            if (node?.complete && node.naturalWidth > 0 && !loaded) setLoadedSrc(src);
          }}
          onLoad={() => setLoadedSrc(src)}
          onError={() => setFailedSrc(src)}
        />
      )}
    </div>
  );
}
