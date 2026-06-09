import type { CSSProperties, ImgHTMLAttributes } from "react";

type TemplateImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "width" | "height"> & {
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  priority?: boolean;
};

export function Image({
  fill,
  width,
  height,
  sizes: _sizes,
  priority: _priority,
  alt = "",
  style,
  ...props
}: TemplateImageProps) {
  const fillStyle: CSSProperties | undefined = fill
    ? {
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
      }
    : undefined;

  return (
    <img
      {...props}
      alt={alt}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      style={{ ...fillStyle, ...style }}
    />
  );
}
