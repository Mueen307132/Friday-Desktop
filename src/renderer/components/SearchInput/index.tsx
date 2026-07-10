import { ChangeEvent, useRef, useState } from 'react';
import debounce from 'lodash/debounce';

type SearchInputType = {
  // eslint-disable-next-line react/require-default-props
  placeholder?: string;
  onChangeValue: (_value: string) => void;
  // eslint-disable-next-line react/require-default-props
  debounced?: boolean;
};

function SearchInput({
  placeholder = 'Search',
  onChangeValue,
  debounced = true,
}: SearchInputType) {
  const debouncedSearch = useRef(
    debounce((value: string) => {
      onChangeValue(value);
    }, 1000),
  );

  const [search, setSearch] = useState('');

  const onChangeSearch = (e: ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    setSearch(e.target.value);
    if (debounced) {
      debouncedSearch.current(e.target.value);
    } else {
      onChangeValue(e.target.value);
    }
  };

  return (
    <div className="relative">
      <input
        type="search"
        className="block w-full px-4 py-3 pr-[35px] text-sm leading-none text-gray-900 border rounded-lg bg-white placeholder-gray-dark focus-visible:outline-none"
        placeholder={placeholder}
        onChange={(e) => {
          onChangeSearch(e);
        }}
        value={search}
      />

      <div className="absolute inset-y-0 end-4 top-[1px] flex items-center ps-3 pointer-events-none">
        <svg
          className="w-4 h-4 text-gray-dark"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 20 20"
        >
          <path
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="m19 19-4-4m0-7A7 7 0 1 1 1 8a7 7 0 0 1 14 0Z"
          />
        </svg>
      </div>
    </div>
  );
}

export default SearchInput;
