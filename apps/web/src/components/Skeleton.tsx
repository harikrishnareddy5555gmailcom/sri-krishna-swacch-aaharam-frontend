import React from 'react';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  width?: string | number;
  height?: string | number;
  borderRadius?: string;
  circle?: boolean;
  variant?: 'text' | 'rect' | 'circle';
}

export function Skeleton({
  width = '100%',
  height = '1rem',
  borderRadius = 'var(--radius-md)',
  circle = false,
  variant,
  className = '',
  style,
  ...props
}: SkeletonProps): React.ReactElement {
  const isCircle = circle || variant === 'circle';
  const effectiveBorderRadius = isCircle
    ? '50%'
    : variant === 'text'
      ? 'var(--radius-sm)'
      : borderRadius;

  return (
    <div
      className={`skeleton-shimmer ${className}`.trim()}
      aria-hidden="true"
      style={{
        width: isCircle ? height : width,
        height,
        borderRadius: effectiveBorderRadius,
        display: 'inline-block',
        ...style,
      }}
      {...props}
    />
  );
}
