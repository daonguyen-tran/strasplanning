import React from "react";

const variantClasses = {
  primary: "bg-gray-800 text-white border border-gray-800 hover:bg-gray-700",
  secondary: "bg-white text-gray-800 border border-gray-300 hover:bg-gray-50",
  muted: "bg-gray-100 text-gray-700 border border-gray-200 hover:bg-gray-200",
  ghost: "text-gray-700 hover:bg-gray-100 border border-transparent",
  danger: "bg-red-100 text-red-500 border border-red-200 hover:bg-red-200",
  outline: "bg-white text-gray-800 border border-gray-400 hover:bg-gray-50 border-dashed",
};

const sizeClasses = {
  sm: "px-2.5 py-1.5 text-xs",
  md: "px-3 py-2 text-sm",
  lg: "px-4 py-2.5 text-sm",
};

function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  loading = false,
  className = "",
  children,
  ...props
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-gray-300 disabled:opacity-50 disabled:cursor-not-allowed";

  const hasText = React.Children.toArray(children).some((child) => {
    if (child === null || child === undefined || child === false) return false;
    if (typeof child === "string") return child.trim().length > 0;
    return true;
  });

  const hasIcon = Boolean(LeftIcon || RightIcon || loading);
  const gapClass = hasText && hasIcon ? "gap-2" : "";

  return (
    <button
      {...props}
      className={cx(
        base,
        variantClasses[variant] || variantClasses.primary,
        sizeClasses[size] || sizeClasses.md,
        fullWidth && "w-full",
        gapClass,
        className
      )}
    >
      {loading && (
        <span className="inline-flex">
          <span className="h-3.5 w-3.5 rounded-full border-2 border-gray-300 border-t-gray-600 animate-spin" />
        </span>
      )}
      {!loading && LeftIcon && <LeftIcon size={14} />}
      {hasText && <span className="whitespace-nowrap">{children}</span>}
      {!loading && RightIcon && <RightIcon size={14} />}
    </button>
  );
}
