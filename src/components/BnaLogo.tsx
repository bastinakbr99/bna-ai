"use client";

import React, { useId } from "react";

interface BnaLogoProps {
  size?: number;
  className?: string;
}

export default function BnaLogo({ size = 40, className = "" }: BnaLogoProps) {
  const uid = useId().replace(/:/g, "");
  const bgId = `bnaBg-${uid}`;
  const hiId = `bnaHi-${uid}`;
  const cloudId = `bnaCloud-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-label="Logo BNA AI"
    >
      <defs>
        <linearGradient
          id={bgId}
          x1="4"
          y1="4"
          x2="60"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="52%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#4f46e5" />
        </linearGradient>
        <linearGradient
          id={hiId}
          x1="10"
          y1="6"
          x2="54"
          y2="38"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient
          id={cloudId}
          x1="12"
          y1="36"
          x2="52"
          y2="56"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#c7d2fe" stopOpacity="0.08" />
        </linearGradient>
      </defs>

      {/* Rounded Squircle Base */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgId})`} />
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="15"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1.5"
      />

      {/* Top Glass Highlight */}
      <path
        d="M18 4H46C53.732 4 60 10.268 60 18V24C48 19 36 17 24 19C15 20.5 8 23 4 26V18C4 10.268 10.268 4 18 4Z"
        fill={`url(#${hiId})`}
      />

      {/* Cloud Accent */}
      <path
        d="M15 53H49C52.3137 53 55 50.3137 55 47C55 44.04 52.85 41.58 50.03 41.1C49.38 36.52 45.45 33 40.7 33C37.65 33 34.95 34.45 33.24 36.7C32.22 36.12 31.04 35.8 29.8 35.8C25.88 35.8 22.7 38.98 22.7 42.9C22.7 43.16 22.72 43.42 22.75 43.67C18.38 43.96 15 47.58 15 52V53Z"
        fill={`url(#${cloudId})`}
      />

      {/* Neural Node Accent */}
      <circle cx="14" cy="15" r="2.2" fill="#bae6fd" fillOpacity="0.9" />
      <circle cx="22" cy="12" r="1.4" fill="#e0f2fe" fillOpacity="0.7" />
      <line
        x1="15.8"
        y1="14.3"
        x2="20.7"
        y2="12.5"
        stroke="#e0f2fe"
        strokeOpacity="0.55"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* AI Sparkle Star */}
      <path
        d="M50 10L51.35 13.65L55 15L51.35 16.35L50 20L48.65 16.35L45 15L48.65 13.65L50 10Z"
        fill="#ffffff"
      />

      {/* BNA Monogram */}
      <text
        x="32"
        y="39.5"
        textAnchor="middle"
        fill="#ffffff"
        fontFamily="Inter, Segoe UI, Arial, sans-serif"
        fontSize="19"
        fontWeight="900"
        letterSpacing="0.8"
      >
        BNA
      </text>

      {/* Bottom Accent Line */}
      <rect
        x="20"
        y="46.5"
        width="24"
        height="2.4"
        rx="1.2"
        fill="#7dd3fc"
        fillOpacity="0.9"
      />
    </svg>
  );
}
