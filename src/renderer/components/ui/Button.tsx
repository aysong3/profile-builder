import React from 'react';

/**
 * Reusable button component matching the AYCD design system.
 *
 * Variants:
 * - primary: Solid green fill (#4caf50), white text — for Add, Generate, Start, Save
 * - secondary: Teal outline (#00bcd4), teal text, transparent bg — for Edit, Tools, Save (secondary)
 * - destructive: Red outline (#f44336), red text, transparent bg — for Remove, Cancel, Delete
 * - ghost: No border, teal text — for icon-only buttons in the button bar
 */

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'destructive' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  children?: React.ReactNode;
}

const variantClasses: Record<string, string> = {
  primary:
    'bg-accent-green hover:bg-green-600 text-white border border-accent-green',
  secondary:
    'bg-transparent hover:bg-accent-teal/10 text-accent-teal border border-accent-teal',
  destructive:
    'bg-transparent hover:bg-accent-red/10 text-accent-red border border-accent-red',
  ghost:
    'bg-transparent hover:bg-navy-600 text-accent-teal border border-transparent',
};

const sizeClasses: Record<string, string> = {
  sm: 'px-3.5 py-1.5 text-base',
  md: 'px-5 py-2 text-[17px]',
  lg: 'px-7 py-3 text-lg',
};

const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  icon,
  children,
  className = '',
  disabled,
  ...props
}) => {
  return (
    <button
      className={`
        inline-flex items-center justify-center gap-1.5
        rounded font-medium
        transition-colors duration-150 ease-in-out
        focus-visible:ring-2 focus-visible:ring-accent-teal focus-visible:ring-offset-1 focus-visible:ring-offset-navy-800
        disabled:opacity-40 disabled:cursor-not-allowed
        no-select cursor-pointer
        ${variantClasses[variant]}
        ${sizeClasses[size]}
        ${className}
      `.trim()}
      disabled={disabled}
      {...props}
    >
      {icon && <span className="flex-shrink-0">{icon}</span>}
      {children}
    </button>
  );
};

export default Button;
