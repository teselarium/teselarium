import type { CSSProperties } from "react";

/**
 * The style of a box drawn in the text color in the shape of `image`: the
 * image is the mask of a `currentColor` box. Only the image's alpha counts,
 * so a multi-color image shows as a silhouette.
 */
export function buildTintedImageStyle(image: string): CSSProperties {
  const maskImage = `url("${image}")`;
  const style: CSSProperties = {
    maskImage,
    WebkitMaskImage: maskImage,
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
    maskPosition: "center",
    WebkitMaskPosition: "center",
    maskSize: "contain",
    WebkitMaskSize: "contain",
    backgroundColor: "currentColor",
  };
  return style;
}
