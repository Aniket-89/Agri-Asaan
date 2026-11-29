"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { CircleNotchIcon } from "@phosphor-icons/react";

import { buttonClass, type ButtonSize, type ButtonVariant } from "./button-class";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  icon?: ReactNode;
};

// A submit button shows a spinner and stops further taps while its form's
// server action runs, so a slow connection does not send the form twice.
export function Button({
  variant,
  size,
  block,
  icon,
  className = "",
  children,
  type = "submit",
  disabled,
  ...props
}: ButtonProps) {
  const { pending } = useFormStatus();
  const busy = type === "submit" && pending;
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={`${buttonClass({ variant, size, block })} ${className}`}
      {...props}
    >
      {busy ? (
        <CircleNotchIcon
          weight="bold"
          className="size-5 shrink-0 motion-safe:animate-spin"
          aria-hidden
        />
      ) : (
        icon
      )}
      {children}
    </button>
  );
}
