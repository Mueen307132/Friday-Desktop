/* eslint-disable react/require-default-props */

type ItemBtnProps = {
  onClick: () => void;
  label: string;
  icon: string;
  background: string;
  /** Slightly smaller height for XZ bottom bar only; default spacing unchanged elsewhere. */
  compact?: boolean;
};

function SalesItemBtn({
  onClick,
  label,
  icon = '',
  background,
  compact = false,
}: ItemBtnProps) {
  const height = compact ? 'h-[14vh] min-h-[120px]' : 'h-[18vh]';
  const gap = compact ? 'gap-3' : 'gap-4';
  const iconSize = compact ? 'w-[34px]' : 'w-[40px]';
  const labelClass = compact
    ? 'font-bold text-base max-[1400px]:text-sm'
    : 'font-bold text-lg max-[1400px]:text-base';

  return (
    <div
      className={`${height} rounded text-center flex flex-col ${gap} items-center rounded-lg ${background} cursor-pointer hover:shadow`}
      onClick={onClick}
      aria-hidden
    >
      <div className="h-[50%] flex items-end">
        <img src={icon} alt="xz-btn" className={iconSize} />
      </div>
      <div className="h-[50%] w-[80%]">
        <span className={labelClass}>{label}</span>
      </div>
    </div>
  );
}

export default SalesItemBtn;
