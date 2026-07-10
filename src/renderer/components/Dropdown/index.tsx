/* eslint-disable react/require-default-props */
function Dropdown({
  label,
  options,
  onChange,
  error,
  placeholder = 'Select',
  defaultValue,
  labelLayout = 'inline',
}: {
  label?: string;
  onChange: (value: any) => void;
  options: { id: number | string; name: string }[];
  placeholder?: string;
  error?: string;
  defaultValue?: number;
  /** `inline` = label beside select (default). `block` = label above select, full width. */
  labelLayout?: 'inline' | 'block';
}) {
  const onChangeValue = (e: { target: { value: any } }) => {
    onChange(e.target.value);
  };

  const selectBaseClassName = `peer h-full min-h-10 min-w-0 rounded border bg-white px-3 text-sm text-gray-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus-visible:outline-none ${
    error && error !== '' ? 'border-red-500' : 'border-gray-200'
  }`;

  if (labelLayout === 'block') {
    return (
      <div className="flex w-full flex-col">
        {label ? (
          <label
            htmlFor="input-label"
            className="mb-1 block text-sm font-semibold text-gray-800"
          >
            {label}
          </label>
        ) : null}
        <select
          id="input-label"
          className={`${selectBaseClassName} w-full`}
          onChange={onChangeValue}
        >
          <option selected disabled>
            {placeholder}
          </option>
          {options.map((opt) => (
            <option
              key={opt.id}
              selected={opt.id === defaultValue}
              value={opt.id}
            >
              {opt.name}
            </option>
          ))}
        </select>
        {error && error !== '' ? (
          <span className="mt-1 w-full text-sm font-medium text-red-500">
            {error}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col">
      <div className="relative flex h-10 w-full min-w-0 items-center gap-2">
        <div className="w-[30%] min-w-0 shrink-0">
          <label htmlFor="input-label" className="text-sm font-semibold">
            {label}
          </label>
        </div>
        <select
          id="input-label"
          className={`${selectBaseClassName} flex-1`}
          onChange={onChangeValue}
        >
          <option selected disabled>
            {placeholder}
          </option>
          {options.map((opt) => (
            <option
              key={opt.id}
              selected={opt.id === defaultValue}
              value={opt.id}
            >
              {opt.name}
            </option>
          ))}
        </select>
      </div>
      {error && error !== '' ? (
        <span className="mt-1 w-full pl-[calc(30%+0.5rem)] text-sm font-medium text-red-500">
          {error}
        </span>
      ) : null}
    </div>
  );
}

export default Dropdown;
