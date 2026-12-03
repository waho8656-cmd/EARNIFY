import React from 'react';

interface VerifiedBadgeProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const VerifiedBadge: React.FC<VerifiedBadgeProps> = ({ size = 'sm' }) => {
  const dim =
    size === 'xl'
      ? 'w-44 h-44 sm:w-52 sm:h-52'
      : size === 'lg'
        ? 'w-7 h-7'
        : size === 'md'
          ? 'w-5 h-5'
          : 'w-[18px] h-[18px]';

  return (
    <span
      className={`${dim} earnify-badge-wrap shrink-0 align-middle select-none`}
      title="Blue Verified Badge"
    >
      <img
        src="/assets/earnify-blue-badge.png"
        alt="Blue Verified Badge"
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain earnify-badge-glow"
      />
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 earnify-badge-sheen" />
    </span>
  );
};
