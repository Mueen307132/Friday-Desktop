/* eslint-disable react/require-default-props */
/* eslint-disable react/jsx-props-no-spreading */
import { InputHTMLAttributes, forwardRef } from 'react';

interface TextInputType extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  onTextChange?: (value: string) => void;
  error?: string;
  custom?: boolean;
}

const TextInput = forwardRef(
  (
    {
      label,
      onTextChange,
      error,
      placeholder = 'Enter',
      custom = false,
      required = false,
      ...props
    }: TextInputType,
    ref: any,
  ) => {
    const onChange = (e: any) => {
      if (onTextChange) onTextChange(e.target.value);
    };
    return (
      <div className="mb-2 w-full">
        <div
          className="mt-1 flex w-full items-center gap-2"
          style={{
            display: custom ? 'block' : 'flex',
            width: custom ? '100%' : '400px',
          }}
        >
          <div
            style={{
              paddingLeft: custom ? '0px' : '0',
              width: !custom ? '30%' : '',
            }}
            className="flex"
          >
            <label htmlFor="input-label" className="text-sm font-semibold">
              {label}
            </label>
            {required && <p className="text-red pl-2">*</p>}
          </div>
          <input
            {...props}
            placeholder={placeholder}
            ref={ref}
            className={`${custom ? 'w-full border border-gray-200 bg-white' : 'w-[75%]'} h-10 rounded px-2.5 py-2 text-sm focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-primary/15 ${error && error !== '' ? 'border border-red' : ''}`}
            onChange={onChange}
          />
        </div>
        <span className="w-full text-red-400 text-sm font-medium">{error}</span>
      </div>
    );
  },
);

export default TextInput;
