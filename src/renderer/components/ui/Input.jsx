import React, { forwardRef, useMemo } from "react";

function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

const baseInput =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm transition focus:border-gray-500 focus:ring-2 focus:ring-gray-200 disabled:opacity-60 disabled:cursor-not-allowed";

export const Input = forwardRef(function Input(
  {
    label,
    helper,
    error,
    className = "",
    containerClassName = "",
    multiline = false,
    leftIcon: LeftIcon,
    rightIcon: RightIcon,
    maxLength = 255,
    rows = 3,
    required = false,
    onRightIconClick,
    rightIconLabel,
    ...props
  },
  ref
) {
  const Tag = multiline ? "textarea" : "input";

  const currentLength = useMemo(() => {
    const value = props.value;
    if (value === null || value === undefined) return 0;
    return String(value).length;
  }, [props.value]);

  const hasIcon = Boolean(LeftIcon || RightIcon);

  return (
    <div className={cx("space-y-1", containerClassName)}>
      {label && (
        <label className="block text-xs font-medium text-gray-700">
          {label}
          {required ? <span className="text-red-500"> *</span> : null}
        </label>
      )}

      <div className="relative flex items-center">
        {LeftIcon ? (
          <LeftIcon
            size={14}
            className="absolute left-3 text-gray-400 pointer-events-none"
          />
        ) : null}

        <Tag
          ref={ref}
          maxLength={maxLength}
          rows={multiline ? rows : undefined}
          className={cx(
            baseInput,
            hasIcon && "pl-9",
            RightIcon && "pr-9",
            error && "border-red-300 focus:border-red-400 focus:ring-red-100",
            className
          )}
          {...props}
        />

        {RightIcon ? (
          onRightIconClick ? (
            <button
              type="button"
              aria-label={rightIconLabel || "Action"}
              onClick={onRightIconClick}
              className="absolute right-2 rounded-md p-1 text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-200"
            >
              <RightIcon size={14} />
            </button>
          ) : (
            <RightIcon
              size={14}
              className="absolute right-3 text-gray-400 pointer-events-none"
            />
          )
        ) : null}
      </div>

      {(helper || error || maxLength) && (
        <div className="flex items-center justify-between text-[11px] leading-tight">
          <span className={cx("text-gray-500", error && "text-red-600")}>
            {error || helper || "\u00a0"}
          </span>
          {maxLength ? (
            <span className="text-gray-400">
              {currentLength}/{maxLength}
            </span>
          ) : null}
        </div>
      )}
    </div>
  );
});

export default Input;
