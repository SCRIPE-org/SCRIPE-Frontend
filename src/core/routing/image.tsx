import type { ComponentPropsWithRef } from "react";

type ImageProps = ComponentPropsWithRef<"img"> & {
  alt: string;
  fill?: boolean;
  priority?: boolean;
  unoptimized?: boolean;
};

/** Vite serves public assets directly. Tenant URLs, data URIs and blobs keep their original src. */
export default function Image({
  alt,
  fill,
  priority,
  unoptimized: _unoptimized,
  loading,
  fetchPriority,
  style,
  ...props
}: ImageProps) {
  return (
    <img
      {...props}
      alt={alt}
      loading={loading ?? (priority ? "eager" : "lazy")}
      fetchPriority={fetchPriority ?? (priority ? "high" : undefined)}
      style={
        fill ? { position: "absolute", inset: 0, width: "100%", height: "100%", ...style } : style
      }
    />
  );
}
