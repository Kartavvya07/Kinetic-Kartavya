"use client";

import Image from "next/image";
import { useState } from "react";
import { Icon, type IconName } from "./ui";

export function TechnologyLogo({
  src,
  size,
  fallback = "skills",
  fallbackSize = size,
  light = false,
}: {
  src?: string;
  size: number;
  fallback?: IconName;
  fallbackSize?: number;
  light?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <Icon name={fallback} size={fallbackSize} />;
  return (
    <Image
      src={src}
      alt=""
      width={size}
      height={size}
      unoptimized
      onError={() => setFailed(true)}
      style={light ? { filter: "invert(1)" } : undefined}
    />
  );
}
