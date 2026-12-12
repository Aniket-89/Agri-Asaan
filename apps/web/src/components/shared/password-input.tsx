"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";

import { controlClass } from "@/components/ui";

type PasswordInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "className" | "id"
> & {
  label: ReactNode;
  hint?: ReactNode;
  toggleLabels: { show: string; hide: string };
};

// A labelled password field with an eye button that shows or hides what was
// typed. It starts hidden, and without JavaScript it stays a plain password
// field. The label is tied to the input by id rather than wrapped around it
// (as Field does), so the button's name does not become part of the field's.
export function PasswordInput({ label, hint, toggleLabels, ...inputProps }: PasswordInputProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeSlashIcon : EyeIcon;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          {...inputProps}
          id={id}
          type={visible ? "text" : "password"}
          className={`${controlClass} pr-14`}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? toggleLabels.hide : toggleLabels.show}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-control text-ink-muted transition hover:text-brand focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:outline-none"
        >
          <Icon className="size-5" aria-hidden />
        </button>
      </div>
      {hint ? <p className="mt-1.5 text-xs text-ink-muted">{hint}</p> : null}
    </div>
  );
}
