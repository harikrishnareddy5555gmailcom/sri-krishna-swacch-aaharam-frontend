import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost' | 'accent';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  children: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  disabled,
  className = '',
  style,
  children,
  ...props
}: ButtonProps): React.ReactElement {
  const getVariantStyles = (): React.CSSProperties => {
    switch (variant) {
      case 'primary':
        return {
          backgroundColor: 'var(--color-primary-600)',
          color: '#ffffff',
          border: '1px solid var(--color-primary-700)',
          boxShadow: 'var(--shadow-xs)',
        };
      case 'secondary':
        return {
          backgroundColor: 'var(--color-bg)',
          color: 'var(--color-neutral-800)',
          border: '1px solid var(--color-border-strong)',
          boxShadow: 'var(--shadow-xs)',
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          color: 'var(--color-primary-600)',
          border: '1px solid var(--color-primary-600)',
        };
      case 'danger':
        return {
          backgroundColor: 'var(--color-error-600)',
          color: '#ffffff',
          border: '1px solid var(--color-error-600)',
          boxShadow: 'var(--shadow-xs)',
        };
      case 'accent':
        return {
          backgroundColor: 'var(--color-accent-600)',
          color: '#ffffff',
          border: '1px solid var(--color-accent-700)',
          boxShadow: 'var(--shadow-xs)',
        };
      case 'ghost':
        return {
          backgroundColor: 'transparent',
          color: 'var(--color-neutral-700)',
          border: '1px solid transparent',
        };
    }
  };

  const getSizeStyles = (): React.CSSProperties => {
    switch (size) {
      case 'sm':
        return {
          padding: '0.375rem 0.75rem',
          fontSize: 'var(--font-size-xs)',
          minHeight: '32px',
        };
      case 'md':
        return {
          padding: '0.5rem 1rem',
          fontSize: 'var(--font-size-sm)',
          minHeight: '40px',
        };
      case 'lg':
        return {
          padding: '0.75rem 1.5rem',
          fontSize: 'var(--font-size-base)',
          minHeight: '48px',
        };
    }
  };

  const isDisabled = disabled || isLoading;

  return (
    <button
      className={`btn btn--${variant} btn--${size} ${className}`.trim()}
      disabled={isDisabled}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.5rem',
        fontWeight: 'var(--font-weight-medium)',
        lineHeight: 1.25,
        borderRadius: 'var(--radius-md)',
        cursor: isDisabled ? 'not-allowed' : 'pointer',
        opacity: isDisabled ? 0.65 : 1,
        transition: 'all var(--transition-fast)',
        fontFamily: 'inherit',
        ...getVariantStyles(),
        ...getSizeStyles(),
        ...style,
      }}
      {...props}
    >
      {isLoading ? (
        <span
          style={{
            display: 'inline-block',
            width: '1em',
            height: '1em',
            border: '2px solid currentColor',
            borderRightColor: 'transparent',
            borderRadius: '50%',
            animation: 'spin 0.75s linear infinite',
          }}
          aria-hidden="true"
        />
      ) : (
        leftIcon
      )}
      {children}
      {!isLoading && rightIcon}
    </button>
  );
}
