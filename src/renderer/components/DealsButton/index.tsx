import type { MouseEvent } from 'react';
import { getCategoryColorTheme } from 'renderer/utils/categoryColorTheme';
import { imageUrlConverter } from 'renderer/screens/parkOrders/unpark.helper';
import { STRINGS } from 'utils/language/en';

/* eslint-disable react/require-default-props */
type ItemBtnProps = {
  name: string;
  price?: number;
  discountStr?: string;
  onClick?: () => void;
  selected?: boolean;
  isSelected?: boolean;
  variantName?: string;
  hasModifiers?: boolean;
  categoryName?: string;
  categoryImgURL?: string;
  useImageBackground?: boolean;
  /** Units selected for this card (when stepper is shown). */
  quantity?: number;
  /** Show selected count row (e.g. for deal quantity cards). */
  showStepper?: boolean;
  canIncrement?: boolean;
  onIncrement?: (e: MouseEvent) => void;
  onDecrement?: (e: MouseEvent) => void;
};

function DealBtn({
  name,
  discountStr,
  price,
  variantName = '',
  onClick = () => {},
  selected = false,
  isSelected = false,
  hasModifiers = false,
  categoryName = '',
  categoryImgURL = '',
  useImageBackground = false,
  quantity = 0,
  showStepper = false,
}: ItemBtnProps) {
  const qty = Number(quantity) || 0;
  /** Modifier-only cards: checkmark when selected. Stepper cards: count lives in the row below. */
  const showTopCheckBadge = isSelected && !showStepper;
  const categoryTheme = getCategoryColorTheme(categoryName);
  const shouldTintByCategory = isSelected && !categoryTheme.isDefault;
  const logoUrl = imageUrlConverter(categoryImgURL, true, 'original');
  const useImageBg = useImageBackground && Boolean(logoUrl);

  return (
    <div
      className={`w-full min-h-[88px] min-[1800px]:min-h-[118px] p-1 min-[1800px]:p-1.5 min-[1800px]:lg:p-2 rounded-lg shadow-md cursor-pointer border transition duration-300 relative flex flex-col ${
        selected
          ? 'border-[2px] border-primary'
          : 'border-[2px] border-transparent hover:border-[#2E76BE]'
      } ${discountStr ? 'justify-between py-2 min-[1800px]:py-3 min-[1800px]:lg:py-4' : 'justify-between'}`}
      style={
        useImageBg
          ? {
              backgroundImage: `url(${logoUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
            }
          : shouldTintByCategory
            ? { backgroundColor: categoryTheme.bg, color: categoryTheme.fg }
            : undefined
      }
      onClick={onClick}
      aria-hidden="true"
    >
      {useImageBg ? (
        <div
          className={`absolute inset-0 ${
            isSelected ? 'bg-black/45' : 'bg-black/35'
          }`}
          aria-hidden
        />
      ) : null}
      <div className="py-1 items-center justify-center text-center">
        {hasModifiers ? (
          <span className="text-xs text-blue-400 font-bold">
            {STRINGS.selectModifiers}
          </span>
        ) : null}
        <span
          className="font-semibold line-clamp-2 text-[15px] min-[1800px]:text-[16px] relative z-[1]"
          style={useImageBg ? { color: '#fff' } : undefined}
        >
          {name}
        </span>
      </div>
      {/* {variantName ? (
        <div className="text-center">
          <span className="text-xs text-red">{variantName}</span>
        </div>
      ) : null} */}
      {showTopCheckBadge ? (
        <span className="absolute top-2 right-2 bg-[#87AB5B] p-1 rounded-full max-w-fit z-[2]">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth="2.5"
            stroke="currentColor"
            className="w-4 h-4"
            color="white"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m4.5 12.75 6 6 9-13.5"
            />
          </svg>
        </span>
      ) : null}
      {showStepper ? (
        <div
          className={`mt-auto flex items-center justify-center gap-1 pt-1 ${
            useImageBg ? 'border-t border-white/30' : 'border-t border-gray-100'
          } relative z-[1]`}
        >
          <span
            className="min-w-[1.25rem] text-center text-xs font-semibold tabular-nums"
            style={
              useImageBg
                ? { color: '#fff' }
                : shouldTintByCategory
                  ? { color: categoryTheme.fg }
                  : undefined
            }
          >
            {qty}
          </span>
        </div>
      ) : null}
    </div>
  );
}

export default DealBtn;
