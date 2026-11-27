import React from 'react';

export function Logo({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{ flex: 'none', filter: 'drop-shadow(0 6px 14px rgba(13,148,136,.35))' }}>
      <defs><linearGradient id="lg-ds" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0d9488" /><stop offset="1" stopColor="#0ea5e9" /></linearGradient></defs>
      <rect width="64" height="64" rx="16" fill="url(#lg-ds)" />
      <path d="M32 10c6 9 12 16 12 23a12 12 0 0 1-24 0c0-7 6-14 12-23z" fill="#fff" />
      <path d="M8 50c8-8 40-8 48 0" stroke="#FBBF24" strokeWidth="5" fill="none" strokeLinecap="round" />
    </svg>
  );
}
