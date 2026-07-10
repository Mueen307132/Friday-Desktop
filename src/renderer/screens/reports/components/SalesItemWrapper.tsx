/* eslint-disable react/require-default-props */
import { DecoratedPrice, GetDefaultCurrencySymbol } from 'utils/helper';
import { printer } from 'utils/icons';

type ItemBtnProps = {
  price: number;
  label: string;
  type?: 'price' | 'text' | 'custom';
  background?: string;
  iconHide?: boolean;
  count?: number;
  onClick?: () => void;
  /** Smaller padding/height for XZ bottom bar; omit everywhere else — default matches original card layout. */
  compact?: boolean;
};

function SalesItemWrapper({
  price,
  count,
  label,
  type = 'price',
  background = 'bg-gray-50',
  iconHide = false,
  onClick,
  compact = false,
}: ItemBtnProps) {
  const priceStr =
    type === 'price'
      ? DecoratedPrice(price, false, false)
      : type === 'custom'
        ? parseFloat(price?.toString())
            ?.toFixed(2)
            ?.replace(/\d(?=(\d{3})+\.)/g, '$&,')
        : price;

  const defaultCurrency = GetDefaultCurrencySymbol() || 'Rs.';
  const showCount = count !== undefined && type !== 'text';

  const boxClass = compact
    ? `relative min-h-[120px] max-h-[16vh] rounded-xl border border-gray-200 shadow-sm hover:shadow-lg transition-all duration-200 flex flex-col items-center justify-center text-center px-4 py-4 gap-3 max-[1300px]:px-3 max-[1300px]:py-3 max-[1300px]:gap-2 max-[1300px]:min-h-[110px] ${background} ${onClick ? 'cursor-pointer' : ''}`
    : `relative min-h-[160px] max-h-[20vh] rounded-xl border border-gray-200 shadow-sm hover:shadow-lg transition-all duration-200 flex flex-col items-center justify-center text-center px-6 py-6 gap-5 max-[1300px]:px-5 max-[1300px]:py-5 max-[1300px]:gap-4 max-[1300px]:min-h-[150px] ${background} ${onClick ? 'cursor-pointer' : ''}`;

  const labelClass = compact
    ? 'text-sm font-semibold uppercase tracking-wide text-gray-600 max-[1300px]:text-xs w-full'
    : 'text-base font-semibold uppercase tracking-wide text-gray-600 max-[1300px]:text-sm w-full';

  const countClass = compact
    ? 'text-lg font-bold text-gray-800 tabular-nums max-[1300px]:text-base'
    : 'text-xl font-bold text-gray-800 tabular-nums max-[1300px]:text-lg';

  const currencySize = compact
    ? showCount
      ? 'text-xl max-[1300px]:text-lg'
      : 'text-2xl max-[1300px]:text-xl'
    : showCount
      ? 'text-2xl max-[1300px]:text-2xl'
      : 'text-3xl max-[1300px]:text-2xl';

  const priceSize = compact
    ? showCount
      ? 'text-xl text-gray-800 max-[1300px]:text-lg'
      : 'text-2xl text-gray-900 max-[1300px]:text-xl'
    : showCount
      ? 'text-2xl text-gray-800 max-[1300px]:text-2xl'
      : 'text-3xl text-gray-900 max-[1300px]:text-2xl';

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={boxClass}
    >
      {/* Icon */}
      {!iconHide && (
        <div className="absolute right-3 top-3 rounded-md bg-white/70 p-1 shadow-sm">
          <img src={printer} alt="printer" className="w-4 h-4 opacity-70" />
        </div>
      )}

      {/* Label */}
      <span className={labelClass}>{label}</span>

      {/* Values - centered */}
      <div className="flex flex-col items-center justify-center gap-2 w-full">
        {showCount && (
          <div className="flex items-center justify-center gap-2">
            <span className="text-xs font-medium text-gray-500">
              Order Count
            </span>
            <span className={countClass}>{count}</span>
          </div>
        )}

        <div className="flex items-center justify-center gap-1.5">
          {(type === 'price' || type === 'custom') && (
            <span
              className={`font-extrabold tracking-tight leading-none text-gray-600 ${currencySize}`}
            >
              {defaultCurrency}
            </span>
          )}
          <span
            className={`font-extrabold tracking-tight tabular-nums leading-none ${priceSize}`}
          >
            {priceStr}
          </span>
        </div>
      </div>

      {/* Accent line */}
      <div className="absolute inset-x-0 bottom-0 h-[3px] rounded-b-xl bg-gradient-to-r from-transparent via-gray-300/40 to-transparent" />
    </div>
  );
}

export default SalesItemWrapper;
