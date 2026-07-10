/* eslint-disable import/no-cycle */
import { DecoratedPrice } from 'utils/helper';
import { StaticCartContext } from 'renderer/lib/context/StaticCartContext';
import { useContext, useEffect, useRef, useState } from 'react';
import { ModifierList } from './CartBody';
import DealButton from './DealButtons';
import NotesModal from './NotesModal';
import { STRINGS } from 'utils/language/en';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { useCartModifierExpand } from './CartModifierExpandContext';
import { useNavigate } from 'react-router-dom';
import {
  seedDeal,
  setEditingDeal,
  setCategory,
  setItemGroup,
} from 'renderer/screens/menu/menu.slice';
import APP_ROUTES from 'renderer/lib/navigation/Routes';

function DealView({
  deal,
  customStatic = false,
  options,
}: {
  deal: any;
  customStatic: boolean;
  options?: boolean;
}) {
  const divRef = useRef<HTMLDivElement>(null);
  const isStatic = useContext(StaticCartContext);
  const dispatch = useAppDispatch();

  const TotalPrice =
    (Number(deal.dealPrice) || 0) * (Number(deal.totalCount) || 0);
  const [notesModal, setNotes] = useState({ state: false, product: {} });
  const [showOptions, setOptions] = useState(false);
  const [changeModal, setChangeModal] = useState('');
  const expandCtx = useCartModifierExpand();
  const allModifierDetailsOpen = expandCtx?.allModifierDetailsOpen ?? true;
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const storeTaxes = useAppSelector((state) => state.store.taxes);
  const cartItems = useAppSelector((state) => state.cart.cartItems);
  const navigate = useNavigate();
  const GetVariantText = (variant: {
    id?: number;
    selection?: any;
  }): string => {
    const itemsToShow = variant.id
      ? Object.values(variant?.selection).map((selected: any) => selected?.name)
      : [''];
    return itemsToShow.join('-');
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (divRef.current && !divRef.current.contains(event.target as Node)) {
        setOptions(false); // Call the function when clicking outside
      }
    };

    // Add event listener
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      // Clean up the event listener on unmount
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const showDealMenu = !customStatic;
  const menuInOptionsColumn = options === true;

  const handleEdit = () => {
    const dealCartItems = cartItems.filter(
      (item: any) =>
        item.dealInternalId === deal.dealInternalId &&
        item.dealCount === deal.totalCount,
    );
    if (dealCartItems.length === 0) return;
    const firstItem = dealCartItems[0];
    const dealId = firstItem.dealId as number;
    dispatch(
      seedDeal({
        id: dealId,
        name: deal.dealName,
        requiredProd: 0,
        products: dealCartItems,
      }),
    );
    dispatch(
      setEditingDeal({
        dealInternalId: deal.dealInternalId,
        dealCount: deal.totalCount,
        dealId,
      }),
    );
    dispatch(setItemGroup({ id: 0, name: '' }));
    dispatch(setCategory({ id: dealId, name: deal.dealName }));
    setOptions(false);
    navigate(APP_ROUTES.menuFullPath);
  };

  return (
    <div className="relative flex flex-col gap-1 rounded-md border border-gray-300 bg-white p-1.5 xl:p-2">
      <div className="relative" ref={divRef}>
        <div className="flex items-start gap-1">
          <div className="relative min-w-0 flex-1">
            {showDealMenu && !menuInOptionsColumn ? (
              <div className="flex min-w-0 items-start justify-between gap-1">
                <span className="block line-clamp-2 break-words text-sm font-bold xl:text-base">
                  {deal.dealName}
                </span>
                <button
                  type="button"
                  className="shrink-0 cursor-pointer text-xs font-bold xl:text-sm"
                  onClick={() => {
                    setOptions(!showOptions);
                  }}
                >
                  ...
                </button>
              </div>
            ) : (
              <span className="block line-clamp-2 break-words text-xs font-bold xl:text-sm">
                {deal.dealName}
              </span>
            )}
          </div>
          <div className="w-[124px] flex-shrink-0 self-center text-center">
            {isStatic || customStatic === true ? (
              <span className="text-sm font-semibold xl:text-base">
                {deal.totalCount}
              </span>
            ) : (
              <DealButton
                current={deal?.totalCount}
                dealId={deal.dealInternalId}
                showEdit={!isStatic ? true : false}
                onEdit={handleEdit}
              />
            )}
          </div>
          <div className="w-[92px] flex-shrink-0 self-center pr-1 text-right">
            <span className="text-xs font-bold tabular-nums xl:text-sm">
              {DecoratedPrice(TotalPrice)}
            </span>
          </div>
          {showDealMenu && menuInOptionsColumn && (
            <button
              type="button"
              className="w-5 flex-shrink-0 cursor-pointer self-center text-right text-sm font-bold xl:text-base"
              onClick={() => {
                setOptions(!showOptions);
              }}
            >
              ...
            </button>
          )}
        </div>
      </div>
      <div>
        {Object.values(deal.products)?.map((product: any, idx: number) => {
          const productKey = `${deal.dealInternalId}-${product?.id ?? 'p'}-${idx}`;
          const showMods = product.hasModifiers;
          const modsVisible = showMods && allModifierDetailsOpen;
          const variantLine = product.variant
            ? GetVariantText(product.variant)
            : '';
          const isCustomizeLine = String(product?.name ?? '')
            .trim()
            .toLowerCase()
            .includes('customize');
          const lineTitle = isCustomizeLine
            ? variantLine ||
              String(product.variantName ?? '').trim() ||
              product.name
            : product.name;
          return (
            <div
              key={productKey}
              className=" my-1 border-solid border-[2px] border-[#8E99A5] rounded-md border-opacity-35"
            >
              <div className="flex justify-between bg-gray-100 p-2">
                <div
                  onClick={() => {
                    setNotes({ state: true, product: product });
                  }}
                >
                  <span className="text-sm font-semibold">{lineTitle}</span>
                  {!isCustomizeLine && variantLine ? (
                    <span className="font-bold text-sm text-gray-900 py-0">
                      {variantLine}
                    </span>
                  ) : null}
                </div>
                <span className="font-bold text-sm text-gray-dark py-0">
                  x{product.quantity}
                </span>
              </div>
              <div>
                {modsVisible && <ModifierList modifiers={product?.modifiers} />}
              </div>
              {product.notes && (
                <div className="text-base text-red-500">
                  {STRINGS.notes} : {product.notes}
                </div>
              )}{' '}
            </div>
          );
        })}
      </div>

      {notesModal.state && (
        <NotesModal
          onCloseModal={() => {
            setNotes({ state: false, product: {} });
          }}
          product={notesModal.product}
        />
      )}
    </div>
  );
}

export default DealView;
