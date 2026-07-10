import { useEffect, useState } from 'react';
import { DecoratedPrice } from 'utils/helper';
import { imageUrlConverter } from 'renderer/screens/parkOrders/unpark.helper';
import {
  getCachedCategoryImageStatus,
  setCachedCategoryImageStatus,
} from 'renderer/utils/categoryImageLoadCache';

/* eslint-disable react/require-default-props */
type ItemBtnProps = {
  name: string;
  price?: number;
  discountStr?: string;
  onClick?: () => void;
  selected?: boolean;
  isOpen?: boolean;
  /** Category-themed background (hex); omit for default white. */
  categoryBg?: string;
  categoryFg?: string;
  /** Product grid prev/next: filled primary-tint style (ignores default white). */
  pagination?: boolean;
  categoryImgURL?: string;
  useImageBackground?: boolean;
  /** Apply Lance Sans font family to the name label (category cards). */
  useCategoryFont?: boolean;
  /** When true, removes the fixed min-height so the card sizes to its content. */
  autoHeight?: boolean;
  /** When true, tightens spacing and reduces text sizes (Quick Access cards). */
  compact?: boolean;
};
function ItemBtn({
  name,
  discountStr,
  price,
  onClick = () => {},
  selected = false,
  isOpen = false,
  categoryBg,
  categoryFg,
  pagination = false,
  categoryImgURL = '',
  useImageBackground = false,
  useCategoryFont = false,
  autoHeight = false,
  compact = false,
}: ItemBtnProps) {
  const priceStr = price || price === 0 ? `${DecoratedPrice(price)}` : '';
  const themed = Boolean(categoryBg);
  const navPagination = pagination && !themed;
  const logoUrl =
    categoryImgURL.startsWith('file://') || categoryImgURL.startsWith('data:')
      ? categoryImgURL
      : imageUrlConverter(categoryImgURL, true, 'original');
  const wantImageBg =
    !pagination &&
    useImageBackground &&
    Boolean(categoryImgURL) &&
    Boolean(logoUrl);
  const [imageStatus, setImageStatus] = useState<'idle' | 'ok' | 'fail'>(() => {
    if (!wantImageBg || !logoUrl) return 'idle';
    return getCachedCategoryImageStatus(logoUrl) ?? 'idle';
  });

  useEffect(() => {
    if (!wantImageBg || !logoUrl) {
      setImageStatus('idle');
      return;
    }
    const cached = getCachedCategoryImageStatus(logoUrl);
    setImageStatus(cached ?? 'idle');
  }, [logoUrl, wantImageBg]);

  const useImageBg = wantImageBg && imageStatus === 'ok';
  const imagePending = wantImageBg && imageStatus === 'idle';
  const suppressImageCardShadow = wantImageBg && (useImageBg || imagePending);

  const photoTitleShadow =
    '[text-shadow:0_2px_10px_rgba(0,0,0,0.88),0_1px_4px_rgba(0,0,0,0.65),0_0_12px_rgba(0,0,0,0.35)]';
  const solidThemeTitleShadow = '[text-shadow:0_1px_3px_rgba(0,0,0,0.22)]';

  return (
    <div
      className={`w-full ${autoHeight ? 'h-full' : 'min-h-[66px] h-full min-[1800px]:min-h-[88px]'} p-1 min-[1800px]:p-1.5 min-[1800px]:lg:p-2 rounded-lg cursor-pointer ${
        suppressImageCardShadow || navPagination ? '' : 'shadow-md'
      } ${
        navPagination
          ? 'border-2 border-primary/50 bg-gradient-to-br from-primary-xlight to-primary-light transition duration-300 hover:border-primary hover:from-primary-light hover:to-primary-xlight hover:shadow-lg active:brightness-95'
          : imagePending
            ? 'bg-stone-200 animate-pulse'
            : themed
              ? ''
              : 'bg-white hover:bg-primary-light'
      } ${
        selected
          ? 'border-[2px] border-primary'
          : navPagination
            ? ''
            : 'border border-[2px] border-transparent transition duration-300 hover:border-[#2E76BE]'
      } flex flex-col relative ${
        discountStr
          ? 'justify-between py-2 min-[1800px]:py-3 min-[1800px]:lg:py-4'
          : 'justify-center'
      }`}
      style={
        useImageBg
          ? {
              backgroundImage: `url(${logoUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
            }
          : imagePending
            ? undefined
            : categoryBg
              ? { backgroundColor: categoryBg }
              : undefined
      }
      onClick={onClick}
      aria-hidden="true"
    >
      {wantImageBg && logoUrl && imageStatus === 'idle' ? (
        <img
          src={logoUrl}
          alt=""
          className="pointer-events-none absolute h-0 w-0 opacity-0"
          decoding="async"
          fetchPriority="low"
          onLoad={() => {
            setCachedCategoryImageStatus(logoUrl, 'ok');
            setImageStatus('ok');
          }}
          onError={() => {
            setCachedCategoryImageStatus(logoUrl, 'fail');
            setImageStatus('fail');
          }}
        />
      ) : null}
      {/* No darkening layer on product photos — image stays full strength; labels use text-shadow. */}
      {isOpen ? (
        <div className="absolute top-1.5 right-1.5 min-[1800px]:top-2 min-[1800px]:right-2 bg-green-100 text-green-800 text-[9px] min-[1800px]:text-[10px] font-semibold px-1.5 py-0.5 min-[1800px]:px-2 rounded z-10">
          Open
        </div>
      ) : (
        ''
      )}

      <div
        className={`relative z-[1] flex min-h-0 flex-1 items-center justify-center text-center  py-0.5  min-[1800px]:py-1`}
      >
        <span
          className={`px-0.5 font-black leading-snug break-words ${compact ? 'text-[13px]' : 'text-[14px] min-[1800px]:text-[16px]'} ${
            navPagination && !categoryFg ? 'text-primary' : ''
          } ${
            useImageBg
              ? photoTitleShadow
              : imagePending
                ? ''
                : categoryFg
                  ? solidThemeTitleShadow
                  : ''
          }`}
          style={{
            ...{ fontFamily: "'DM Sans', sans-serif" },
            ...(useImageBg
              ? { color: '#fff' }
              : imagePending
                ? { color: '#292524' }
                : categoryFg
                  ? { color: categoryFg }
                  : {}),
          }}
        >
          {name}
        </span>
      </div>

      {discountStr && (
        <div className="flex-shrink-0 text-center">
          <span
            className={`text-[9px] min-[1800px]:text-[10px] min-[1800px]:lg:text-xs text-red break-words ${
              useImageBg ? photoTitleShadow : ''
            }`}
          >
            {discountStr}
          </span>
        </div>
      )}
      {priceStr !== '' && (
        <div
          className={`relative z-[1] flex flex-shrink-0 items-center justify-center py-0.5 min-[1800px]:py-1`}
        >
          <span
            className={`text-[15px] font-black min-[1800px]:text-base ${
              useImageBg
                ? photoTitleShadow
                : imagePending
                  ? ''
                  : categoryFg
                    ? solidThemeTitleShadow
                    : ''
            }`}
            style={
              useImageBg
                ? { color: '#fff' }
                : imagePending
                  ? { color: '#292524' }
                  : categoryFg
                    ? { color: categoryFg }
                    : undefined
            }
          >
            {priceStr}
          </span>
        </div>
      )}
    </div>
  );
}

export default ItemBtn;
