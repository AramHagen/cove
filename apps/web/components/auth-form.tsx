'use client';

import Image from 'next/image';
import Link from 'next/link';
import { type FormEvent, useId } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export interface AuthField {
  name: string;
  label: string;
  type: 'text' | 'email' | 'password';
  autoComplete: string;
  placeholder?: string;
}

interface AuthFormProps {
  title: string;
  description: string;
  fields: readonly AuthField[];
  submitLabel: string;
  onSubmit: (values: Record<string, string>) => void;
  onGoogle: () => void;
  /** Why the last attempt failed, shown above the button. */
  error?: string;
  /** True while the details are being checked. */
  submitting?: boolean;
  /** e.g. "Don't have an account?" with a link to the other form. */
  switchPrompt: string;
  switchLabel: string;
  switchHref: string;
}

/**
 * The sign-in and sign-up card. Presentational: it reports the values and
 * shows the error it's given.
 */
export function AuthForm({
  title,
  description,
  fields,
  submitLabel,
  onSubmit,
  onGoogle,
  error,
  submitting = false,
  switchPrompt,
  switchLabel,
  switchHref,
}: Readonly<AuthFormProps>) {
  const id = useId();
  const errorId = `${id}-error`;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSubmit(
      Object.fromEntries(
        fields.map(({ name }) => [name, String(data.get(name) ?? '')]),
      ),
    );
  };

  return (
    <>
      <h2 className="font-serif text-display-h2 text-text">{title}</h2>
      <p className="text-body-xsmall text-text-muted">{description}</p>
      <form
        onSubmit={submit}
        className="flex flex-col gap-3.5"
        aria-label={title}
      >
        {fields.map((field) => (
          <div key={field.name} className="flex flex-col gap-1.5">
            <label
              htmlFor={`${id}-${field.name}`}
              className="text-label-medium text-text-muted"
            >
              {field.label}
            </label>
            <Input
              id={`${id}-${field.name}`}
              name={field.name}
              type={field.type}
              autoComplete={field.autoComplete}
              placeholder={field.placeholder}
              required
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
            />
          </div>
        ))}
        {error && (
          <p id={errorId} role="alert" className="text-body-xsmall text-danger">
            {error}
          </p>
        )}
        <Button type="submit" disabled={submitting} className="w-full">
          {submitLabel}
        </Button>
      </form>
      <Button
        variant="ghost"
        onClick={onGoogle}
        disabled={submitting}
        className="w-full"
      >
        <Image src="/icons/google.svg" alt="" width={18} height={18} />
        Continue with Google
      </Button>
      <p className="text-center text-body-xsmall text-text-muted">
        {switchPrompt}{' '}
        <Link
          href={switchHref}
          className="rounded-md text-text underline outline-none focus-visible:shadow-focus"
        >
          {switchLabel}
        </Link>
      </p>
    </>
  );
}
