import styles from "./Avatar.module.css";

interface AvatarProps {
  name: string;
  size?: "sm" | "md" | "lg";
  src?: string;
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

function getHue(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return Math.abs(hash) % 360;
}

export function Avatar({ name, size = "md", src }: AvatarProps) {
  const initials = getInitials(name);
  const hue = getHue(name);

  return (
    <span
      className={[styles.avatar, styles[size]].join(" ")}
      style={{ "--hue": `${hue}deg` } as React.CSSProperties}
      aria-label={name}
      title={name}
    >
      {src ? (
        <img src={src} alt={name} className={styles.img} />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </span>
  );
}

// Needed for the CSSProperties cast above
import type React from "react";
