/* eslint-disable react/jsx-props-no-spreading */
/* eslint-disable react/jsx-no-useless-fragment */
/* eslint-disable react/require-default-props */
import Select, { ValueContainerProps, components } from 'react-select';

function ValueContainer({ children, ...props }: ValueContainerProps<any>) {
  // eslint-disable-next-line prefer-const
  let [values, input] = children as any;
  const { length } = values || {};
  const otherCount = (length ?? 1) - 1;

  if (Array.isArray(values)) {
    const val = (i: number) => values[i]?.props?.children;
    const converter = (item: number) => {
      const array = Array.from({ length: item || 1 });
      return (
        <>
          {array?.map((_: any, index: number) => (
            <>
              {index > 0 ? (
                <>
                  {otherCount > 0 ? (
                    <span className="select-counter">
                      {` ${otherCount ? '+' : ''}
                       ${otherCount || ''}`}
                    </span>
                  ) : null}
                </>
              ) : (
                <div className="select-counter">
                  <span>{`${val(index)}`}</span>
                </div>
              )}
            </>
          ))}
        </>
      );
    };
    switch (length) {
      case 1:
        values = converter(1);
        break;
      default:
        values = converter(2);
        break;
    }
  }

  return (
    <components.ValueContainer {...props}>
      {values}
      {input}
    </components.ValueContainer>
  );
}
function MultiValueRemove(props: any) {
  if (props?.data) {
    return true;
  }
  return <components.MultiValueRemove {...props} />;
}
function InputOption({ isSelected, children, innerProps, ...rest }: any) {
  const props = {
    ...innerProps,
  };

  if (children === 'Select all') {
    return (
      <components.Option {...rest} isSelected={isSelected} innerProps={props}>
        {children}
      </components.Option>
    );
  }

  return (
    <components.Option {...rest} isSelected={isSelected} innerProps={props} sel>
      <input
        type="checkbox"
        readOnly
        checked={isSelected}
        style={{ marginRight: 10 }}
        id="id-for-checkbox"
      />
      {children}
    </components.Option>
  );
}

function SelectInput({
  label,
  options,
  onChange,
  error,
  placeholder = 'Select',
  defaultValue,
  isMulti,
  value,
  customClass,
  closeMenuOnSelect = false,
}: {
  label?: string;
  onChange: (value: any) => void;
  options: any;
  placeholder?: string;
  error?: string;
  defaultValue?: number;
  isMulti?: boolean;
  value: any;
  customClass?: string;
  closeMenuOnSelect?: boolean;
}) {
  const component = {
    ValueContainer,
    MultiValueRemove,
    Option: InputOption,
  };
  // const allOption = {
  //   name: 'Select all',
  //   value: '*',
  // };

  return (
    <div>
      <div
        className={`relative flex h-[45px] w-[${customClass || '400px'}] items-center gap-2`}
      >
        {label && (
          <div className="w-[30%]">
            <label htmlFor="input-label" className="text-sm font-semibold">
              {label}
            </label>
          </div>
        )}

        <Select
          value={value}
          getOptionLabel={(option: any) => option.name}
          getOptionValue={(option: any) => option.id || option?.employeeId}
          options={[...options]}
          backspaceRemovesValue
          onChange={(selected: any, event: { action?: string }) => {
            if (selected !== null && selected?.length > 0) {
              let result: any = [];
              if (selected?.length === options?.length) {
                if (event?.action === 'select-option') {
                  result = [...options];
                }
                return onChange(result);
              }
            }

            return onChange(selected);
          }}
          className={`peer w-[75%] ${!label && 'mx-auto'} rounded  text-gray-500 focus:outline-none focus-visible:outline-none ${error && error !== '' ? 'border border-red' : ''}`}
          isMulti={isMulti}
          placeholder={placeholder}
          components={component as any}
          closeMenuOnSelect={closeMenuOnSelect}
          defaultValue={defaultValue}
          hideSelectedOptions={false}
        />
      </div>
      {error && (
        <p
          className={`mt-1 text-red-400 text-sm font-medium ${label && 'mx-[120px]'}`}
        >
          {error}
        </p>
      )}
    </div>
  );
}

export default SelectInput;
