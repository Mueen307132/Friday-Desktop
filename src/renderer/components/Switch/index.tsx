/* eslint-disable jsx-a11y/label-has-associated-control */
/* eslint-disable react/require-default-props */
import { InputHTMLAttributes, forwardRef } from 'react';

interface SwitchInputType extends InputHTMLAttributes<HTMLInputElement> {
  defaultChecked?: boolean;
  label?: string;
  onClickHandle?: any;
}

const SwitchInput = forwardRef(
  ({ defaultChecked = true, label = '', onClickHandle }: SwitchInputType) => {
    const id = Math.random().toString();
    const handleClick = () => {
      if (onClickHandle) onClickHandle(label);
    };
    return (
      <div className="inline-flex items-center">
        <div className="relative inline-block w-8 h-4 rounded-full cursor-pointer bg-[#A0A4A7]">
          <input
            checked={defaultChecked}
            id={id}
            type="checkbox"
            onClick={handleClick}
            className="absolute w-8 h-4 transition-colors duration-300 rounded-full appearance-none cursor-pointer peer bg-blue-gray-100 checked:bg-blue-500 peer-checked:border-blue-500 peer-checked:before:bg-blue-500"
          />
          <label
            htmlFor={id}
            className="before:content[''] absolute top-2/4 -left-1 h-5 w-5 -translate-y-2/4 cursor-pointer rounded-full border border-blue-gray-100 bg-white shadow-md transition-all duration-300 before:absolute before:top-2/4 before:left-2/4 before:block before:h-10 before:w-10 before:-translate-y-2/4 before:-translate-x-2/4 before:rounded-full before:bg-blue-gray-500 before:opacity-0 before:transition-opacity hover:before:opacity-10 peer-checked:translate-x-full peer-checked:border-blue-500 peer-checked:before:bg-blue-500"
          >
            <div
              className="inline-block p-5 rounded-full top-2/4 left-2/4 -translate-x-2/4 -translate-y-2/4"
              data-ripple-dark="true"
            />
          </label>
        </div>
      </div>
    );
  },
);

export default SwitchInput;
