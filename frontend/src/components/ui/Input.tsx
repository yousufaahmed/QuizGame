import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export default function Input({ label, error, id, className = '', ...rest }: InputProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-gray-300">
          {label}
        </label>
      )}
      <input
        id={inputId}
        {...rest}
        className={[
          'w-full rounded-lg bg-game-panel border px-4 py-2.5 text-white',
          'placeholder:text-gray-500 outline-none transition-colors',
          'focus:border-game-gold focus:ring-1 focus:ring-game-gold/30',
          error ? 'border-red-500' : 'border-white/20',
          className,
        ].join(' ')}
      />
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
