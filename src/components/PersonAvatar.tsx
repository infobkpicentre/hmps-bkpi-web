import React from "react";

interface PersonAvatarProps {
  initials: string;
  gender?: "female" | "male";
  gradientClass?: string;
  size?: "sm" | "md" | "lg";
}

export default function PersonAvatar({
  initials,
  gender = "female",
  gradientClass = "from-emerald-500 to-teal-600",
  size = "md",
}: PersonAvatarProps) {
  const sizeClasses = {
    sm: "w-12 h-12 text-sm",
    md: "w-16 h-16 text-lg",
    lg: "w-20 h-20 text-xl",
  };

  return (
    <div
      className={`relative rounded-2xl bg-gradient-to-br ${gradientClass} ${sizeClasses[size]} flex items-center justify-center text-white font-bold shadow-md overflow-hidden shrink-0 select-none`}
    >
      {/* Subtle decorative silhouette */}
      <svg
        viewBox="0 0 80 80"
        className="absolute inset-0 w-full h-full opacity-25"
        aria-hidden="true"
      >
        <circle cx="40" cy="30" r="14" fill="white" />
        {gender === "female" ? (
          <path
            d="M16 74 C16 53 26 44 40 44 C54 44 64 53 64 74 Z"
            fill="white"
          />
        ) : (
          <path
            d="M14 76 C14 56 25 47 40 47 C55 47 66 56 66 76 Z"
            fill="white"
          />
        )}
      </svg>
      <span className="relative z-10 tracking-tight drop-shadow-sm">
        {initials}
      </span>
      <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-amber-300/80 blur-[1px]" />
    </div>
  );
}
