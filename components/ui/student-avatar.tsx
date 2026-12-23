"use client";

import { Avatar } from "radix-ui";

type StudentAvatarProps = {
  name?: string | null;
  email?: string | null;
  photoURL?: string | null;
  size?: "sm" | "md" | "lg";
};

const sizes = { sm: 32, md: 40, lg: 80 };

export function StudentAvatar({
  name,
  email,
  photoURL,
  size = "md",
}: StudentAvatarProps) {
  const words = name?.trim().split(/\s+/) ?? [];
  const first = words[0] || email?.trim() || "?";
  const last = words.length > 1 ? words[words.length - 1] : "";
  const initials = (
    Array.from(first)[0] + (Array.from(last)[0] ?? "")
  ).toLocaleUpperCase("pt-BR");
  const tone =
    Array.from(initials).reduce((sum, c) => sum + c.charCodeAt(0), 0) % 3;
  const pixels = sizes[size];
  const src =
    photoURL && /^https:\/\/lh\d+\.googleusercontent\.com\//i.test(photoURL)
      ? photoURL
      : undefined;
  return (
    <Avatar.Root
      aria-hidden="true"
      className={`avatar tone${tone} shrink-0 overflow-hidden`}
      style={{
        width: pixels,
        height: pixels,
        fontSize: Math.round(pixels * 0.375),
      }}
    >
      {src && (
        <Avatar.Image
          key={src}
          src={src}
          alt=""
          referrerPolicy="no-referrer"
          className="size-full object-cover"
        />
      )}
      <Avatar.Fallback>{initials}</Avatar.Fallback>
    </Avatar.Root>
  );
}
