/* eslint-disable jsx-a11y/interactive-supports-focus */
/* eslint-disable jsx-a11y/click-events-have-key-events */
import { useEffect, useContext, useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { reset } from 'utils/icons';
import { LoaderDispatchContext } from 'renderer/lib/context/LoaderContext';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import setStoreData, {
  addKitchenPrinters,
} from 'renderer/screens/auth/auth.helper';
import { useLazyFetchTerminalInfoQuery } from 'renderer/screens/store/store.api';
import {
  menuApi,
  useLazyFetchMenuQuery,
  useLazyFetchPOSLimitDiscountsQuery,
  useLazySyncMenuQuery,
  useLazyFetchDiscountByStoreQuery,
  useLazySyncStoreSettingsQuery,
  useLazySyncDealsQuery,
  useLazyGetModifiersQuery,
  useLazyGetProductOptionsQuery,
} from '../../menu/menu.api';
import { menuMasterSlaveApi } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import { discountMasterSlaveApi } from 'renderer/hooks/masterSlaveHooksSlices/discount/discount.api';
import {
  useLazyGetLoyaltySettingsQuery,
  useLazyGetPromotionsByStoreIdQuery,
} from 'renderer/screens/loyalty/loyalty.api';
import { resetCart } from '../../cart/cart.slice';
import { setCurrency } from 'renderer/screens/store/store.slice';
import { setLoyaltyTerm } from 'renderer/screens/customer/customer.slice';
import { set } from 'lodash';

function Sync() {
  useEffect(() => {
    const execute = async () => {
      const data = await window.app.getAppVersion();
    };
    execute();
  }, []);

  const dispatch = useAppDispatch();
  const setLoading = useContext(LoaderDispatchContext);
  const navigate = useNavigate();

  const { store, terminal, tenantId } = useAppSelector((state) => state.store);

  // Queries
  const [fetchMenu] = useLazyFetchMenuQuery();
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [totalProducts, setTotalProducts] = useState(0);
  const [syncedProducts, setSyncedProducts] = useState(0);
  const [
    fetchPromotions,
    { data: promotionsData, isSuccess: promotionSuccess },
  ] = useLazyGetPromotionsByStoreIdQuery();
  const [fetchPOSDiscounts] = useLazyFetchPOSLimitDiscountsQuery();
  const [fetchTerminalInfo, { isSuccess: terminalSuccess, data: storeData }] =
    useLazyFetchTerminalInfoQuery();
  const [
    fetchLoyaltySettings,
    { isSuccess: loyaltySuccess, data: loyaltyData },
  ] = useLazyGetLoyaltySettingsQuery();
  const setLoader = useContext(LoaderDispatchContext);

  // Sync API hooks
  const [syncMenu] = useLazySyncMenuQuery();
  const [fetchModifiers] = useLazyGetModifiersQuery();
  const [fetchProductOptions] = useLazyGetProductOptionsQuery();
  const [fetchDiscountByStore] = useLazyFetchDiscountByStoreQuery();
  const [syncStoreSettings] = useLazySyncStoreSettingsQuery();
  const [syncDeals] = useLazySyncDealsQuery();
  const PAGE_SIZE = 20;
  const onSyncMenu = async () => {
    setSyncModalOpen(true);
    setSyncMessage('Fetching menu (item groups & categories)');
    setTotalProducts(0);
    setSyncedProducts(0);

    try {
      // 1. Fetch menu (item groups + categories) first
      const menuMeta = await fetchMenu(store?.id).unwrap();
      if (!menuMeta?.items) {
        throw new Error('Invalid menu response');
      }

      // 2. Insert menu (item groups + categories) immediately – no products yet
      await window.app.insertMenu(menuMeta);

      // 3. Fetch products in pages and insert each page as it’s received
      setSyncMessage('Syncing products');
      let skip = 0;
      let totalCount = 0;

      while (true) {
        const response = await syncMenu({
          storeId: store?.id,
          skipCount: skip,
          maxResultCount: PAGE_SIZE,
        });
        if (!response?.isSuccess) {
          throw new Error('Product sync failed');
        }
        const { items, totalCount: count } = response.data;

        if (skip === 0) {
          totalCount = count;
          setTotalProducts(count);
        }

        if (!items?.length) break;

        await window.app.insertProducts({
          products: items,
          clearFirst: skip === 0,
        });

        setSyncedProducts((prev) => {
          const next = prev + items.length;
          setSyncMessage(`Syncing products (${next} / ${totalCount})`);
          return next;
        });

        if (skip + items.length >= totalCount) break;
        skip += PAGE_SIZE;
      }

      // 4. Fetch modifiers and sync into DB
      setSyncMessage('Syncing modifiers');
      const modifiersResponse = await fetchModifiers(store?.id);
      if (modifiersResponse?.data) {
        await window.app.insertModifiers(modifiersResponse.data);
      }

      // 5. Fetch variant options (product-option) and sync into DB
      setSyncMessage('Syncing variant options');
      const productOptionsResponse = await fetchProductOptions(store?.id);
      if (productOptionsResponse?.data) {
        await window.app.insertVariantOptions(productOptionsResponse.data);
      }

      setSyncMessage('Complete!');
      dispatch(resetCart());
      dispatch(menuMasterSlaveApi.util.resetApiState());
      dispatch(menuApi.util.resetApiState());
      setSyncModalOpen(false);
      navigate(APP_ROUTES.menu);
    } catch (error) {
      console.error('Menu sync failed', error);
      setSyncModalOpen(false);
    }
  };

  const onSyncDiscountsByStore = async () => {
    if (!store?.id || !tenantId) return;
    setLoading(true);
    try {
      const byStoreResult = await fetchDiscountByStore({
        storeId: store.id,
        tenantId,
      });
      if (byStoreResult.data) {
        const all = byStoreResult.data || [];
        const deals = all.filter((d: any) => d.type === 7);
        const posDiscountLimit = all.filter((d: any) => d.type === 5);
        const productDiscounts = all.filter((d: any) => d.type === 1);
        const orderVoucherDiscounts = all.filter(
          (d: any) => d.type === 4 || d.type === 6,
        );

        await window.app.insertDiscounts({
          productDiscounts,
          orderVoucherDiscounts,
          posDiscountLimit,
        });

        await window.app.insertDeals({ deals });     
        dispatch(discountMasterSlaveApi.util.resetApiState());
      } else if (byStoreResult.isError) {
      }
    } catch (ex) {
      console.log(`${ex}, ERROR DURING DISCOUNTS BY STORE FETCH`);
    } finally {
      setLoading(false);
    }
  };

  const onSyncStoreSettings = async () => {
    setLoading(true);
    try {
      const response = await syncStoreSettings(store?.id);
      if (response.isSuccess) {
        // TODO: Handle store settings sync success
        setLoading(false);
      } else if (response.isError) {
        setLoading(false);
      }
    } catch (ex) {
      setLoading(false);
      console.log(`${ex}, ERROR DURING STORE SETTINGS SYNCING`);
    }
  };

  const onSyncTerminal = async () => {
    setLoading(true);
    try {
      // Get terminal code from terminal state
      const terminalCode = terminal?.code;
      if (!terminalCode) {
        setLoading(false);
        return;
      }

      // Call terminalInfo by terminal code
      const terminalInfoResponse = await fetchTerminalInfo(terminalCode);

      if (terminalInfoResponse.isSuccess && terminalInfoResponse.data) {
        const StoreData = terminalInfoResponse.data?.storeDetail;

        if (StoreData) {
          // Update store settings
          const token = await window.app.getFromStorage('token');
          window.app.setIntoStorage({
            key: 'store-config',
            value: JSON.stringify(StoreData),
          });
          window.app.setIntoStorage({
            key: 'currency',
            value: StoreData.currency?.symbol,
          });
          dispatch(setCurrency(StoreData.currency));

          if (StoreData.terminals.isMaster === true) {
            addKitchenPrinters(StoreData?.kitchen_printers);
          }
          setStoreData(
            StoreData,
            dispatch,
            JSON.parse(token).access_token,
            setLoader,
            false,
            true,
          );
        }

        // Call promotions and loyalty settings APIs
        const promotionsPromise = fetchPromotions(store?.id);
        const loyaltySettingsPromise = fetchLoyaltySettings({});

        const [promotionsResponse, loyaltyResponse] = await Promise.all([
          promotionsPromise,
          loyaltySettingsPromise,
        ]);

        // Handle loyalty settings
        if (loyaltyResponse.isSuccess && loyaltyResponse.data) {
          const loyaltyData = loyaltyResponse.data;
          if (terminal.isMaster) {
            await window.app.insertLoyalty({
              loyaltyData,
              promotionsData: promotionsResponse.isSuccess
                ? promotionsResponse.data
                : null,
            });
          }
          window.app.setIntoStorage({
            key: 'Loyalty_Key',
            value: loyaltyData.customTerm,
          });
          dispatch(setLoyaltyTerm(loyaltyData.customTerm));
        }

        setLoading(false);
      } else if (terminalInfoResponse.isError) {
        setLoading(false);
      }
    } catch (ex) {
      setLoading(false);
      console.log(`${ex}, ERROR DURING TERMINAL SYNCING`);
    }
  };


  return (
    <div className="h-full px-4 py-3 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center px-2">
        <img src={reset} alt="Sync" className="h-6 w-6" />
        <span className="font-bold text-lg ml-3">Sync</span>
      </div>

      {/* Sync Options */}
      <div className="flex flex-col gap-3">
        <SyncItem label="Sync Menu" onClick={onSyncMenu} />
        <SyncItem
          label="Sync Deals & Discounts"
          onClick={onSyncDiscountsByStore}
          disabled={!store?.id || !tenantId}
        />
        <SyncItem label="Sync Store Settings" onClick={onSyncTerminal} />
        {/* <SyncItem label="Sync Deals" onClick={onSyncDeals} />  */}
      </div>
      {syncModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white w-[420px] rounded-lg p-6">
            <div className="flex items-center justify-center mb-4">
              <svg
                aria-hidden="true"
                className="w-6 h-6 text-gray-200 animate-spin fill-black mr-3"
                viewBox="0 0 100 101"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
                  fill="currentColor"
                />
                <path
                  d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
                  fill="currentFill"
                />
              </svg>
              <h2 className="text-lg font-semibold">
                {syncMessage || 'Syncing...'}
              </h2>
            </div>

            {totalProducts > 0 && (
              <>
                <div className="w-full bg-gray-200 rounded-full h-3 mb-3">
                  <div
                    className="bg-black h-3 rounded-full transition-all duration-300 ease-out"
                    style={{
                      width: `${(syncedProducts / totalProducts) * 100}%`,
                    }}
                  />
                </div>
                <p className="text-sm text-gray-600 text-center">
                  {syncedProducts} / {totalProducts} products synced
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const SyncItem = ({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) => {
  return (
    <div
      onClick={disabled ? undefined : onClick}
      role="button"
      className={`
        flex items-center
        w-full
        bg-white
        px-5 py-4
        rounded-md
        transition
        active:scale-[0.98]
        ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-gray-50'}
      `}
    >
      <div className="bg-black p-3 rounded-full mr-4 flex items-center justify-center">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth="2.5"
          stroke="currentColor"
          className="w-7 h-7 text-white"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
          />
        </svg>
      </div>

      <span className="font-bold text-md text-gray-800">{label}</span>
    </div>
  );
};

export default Sync;
