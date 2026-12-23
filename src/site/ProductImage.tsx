export function ProductImage({ name, alt }: { name: string; alt: string }) {
  return (
    <img
      src={`/product/${name}.webp`}
      srcSet={`/product/${name}-960.webp 960w, /product/${name}.webp 1440w`}
      sizes="(max-width: 900px) 92vw, 800px"
      alt={alt}
      width="1440"
      height="900"
      loading="lazy"
      decoding="async"
    />
  );
}
