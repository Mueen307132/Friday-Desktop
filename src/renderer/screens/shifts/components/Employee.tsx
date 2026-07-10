import SelectInput from 'renderer/components/Select';

function CustomSelect({
  options,
  onChange,
  value,
  placeHolder,
  isMulti,
}: {
  options: any;
  onChange: any;
  value: any;
  placeHolder: string;
  isMulti: boolean;
}) {
  return (
    <div className="shift-header-wrapper">
      <SelectInput
        isMulti={isMulti}
        value={value}
        placeholder={placeHolder}
        options={options || []}
        onChange={onChange}
        customClass="w-full"
        closeMenuOnSelect={!isMulti}
      />
    </div>
  );
}
export default CustomSelect;
