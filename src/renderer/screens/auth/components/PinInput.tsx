/* eslint-disable react/require-default-props */
import React, { useEffect, useState, forwardRef } from 'react';
import { STRINGS } from 'utils/language/en';

const PinInput = forwardRef(
  (
    {
      length = 4,
      placeholder = '0000',
      onLogin,
      heading = STRINGS.enterPin,
      showHeading = true,
    }: {
      length?: number;
      placeholder?: string;
      onLogin: (value: string) => void;
      heading?: string;
      showHeading?: boolean;
    },
    ref: any,
  ) => {
    const [pin, setPin] = useState('');

    const handleKeyClick = (key: string) => {
      if (/^[0-9]*$/.test(key) && pin.length < length) {
        setPin((prevPin) => prevPin + key);
      }
    };

    const onChange = (e: { target: { value: string } }) => {
      if (e.target.value.replace(/[^0-9.]/g, '').length - 1 < length) {
        const formattedAmount = e.target.value.replace(/[^0-9.]/g, '');
        setPin(formattedAmount);
      }
    };

    useEffect(() => {
      if (pin.length === length) {
        onLogin(pin);
      }
    }, [length, pin]);

    const handleDelete = () => {
      setPin((prevPin) => prevPin.slice(0, -1));
    };

    return (
      <div className="flex flex-col gap-2 text-center w-full">
        {showHeading && (
          <p className="text-2xl font-bold uppercase">{heading}</p>
        )}
        <input
          type={length === 4 ? 'password' : 'text'}
          className="border border-2 border-gray-300 p-3 rounded w-full text-2xl font-semibold text-center placeholder-gray-dark focus:outline-none focus-visible:outline-none"
          placeholder={placeholder}
          value={pin}
          ref={ref}
          onChange={onChange}
        />
        <div className="grid grid-cols-3 gap-4">
          {[7, 8, 9, 4, 5, 6, 1, 2, 3, 0, '<-'].map((key) => (
            <button
              key={key}
              type="button"
              className={`bg-gray hover:bg-gray-dark py-6 rounded transition duration-300 text-2xl ${key === 0 ? 'col-span-2' : ''}`}
              onClick={() =>
                key === '<-' ? handleDelete() : handleKeyClick(String(key))
              }
            >
              {key}
            </button>
          ))}
        </div>
      </div>
    );
  },
);

export default PinInput;
