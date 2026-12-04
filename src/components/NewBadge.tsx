import React from 'react';

interface NewBadgeProps {
  className?: string;
}

export const NewBadge: React.FC<NewBadgeProps> = ({ className = '' }) => {
  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed text-[10px] font-extrabold leading-none tracking-tight whitespace-nowrap shrink-0 shadow-2xs ${className}`}
    >
      Nuevo!!
    </span>
  );
};
