import {
  logo,
  // notification,
  status,
  tables,
  // trackOrder,
  reports,
  user,
  logout,
  fullscreenEnter,
  fullscreenExitWhite,
  settings,
  home,
  userWhite,
  settingsWhite,
  homeWhite,
  tablesWhite,
  // trackOrderWhite,
  statusWhite,
  reportsWhite,
  logoBlue,
  history,
  historyWhite,
  customers,
  brandLogo,
  customersWhite,
  // notificationWhite,
} from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import {
  resetModifierState,
  resetProductState,
  resetVariantState,
} from 'renderer/screens/menu/menu.slice';
import { useContext, useEffect, useRef, useState } from 'react';
import {
  setActiveOrder,
  setRefresh,
} from 'renderer/screens/history/history.slice';
import { resetCart } from 'renderer/screens/cart/cart.slice';
import ConfirmExitModal from './ExitModal';
import socketConnection, { socketInternal } from 'renderer/lib/socket';
import { UPDATE_CLIENT_CART } from 'utils/SocketEvents';
import { setCurrency, setEmployee } from 'renderer/screens/store/store.slice';
import { DecoratedPrice, playAudio, playAudioSequence } from 'utils/helper';
import { OpenShitDispatchContext } from 'renderer/lib/context/OpenShiftContext';
import {
  setCustomer,
  setCustomerLoyalty,
  setLoyaltyTerm,
  setTempPhoneNumber,
} from 'renderer/screens/customer/customer.slice';
import {
  useFetchCustomersQuery,
  useLazyFetchCustomerByIdQuery,
} from 'renderer/screens/customer/customer.api';
import { skipToken } from '@reduxjs/toolkit/query';
import AddressModal from 'renderer/screens/cart/component/CustomerAddressesModal';
import PhoneNumberModal from 'renderer/screens/cart/component/PhoneNumberModal';
import {
  useLazyAdvanceOrdersListQuery,
  useUpdateOrderArrayPreparationStatusMutation,
} from 'renderer/hooks/masterSlaveHooksSlices/order/order.api';
import {
  ORDER_PREPARATION_STATUS,
  ORDER_TPYE_INTERNAL,
  ORDER_TYPE,
} from 'utils/types';
import moment from 'moment';
import { createPortal } from 'react-dom';
// import { setEmployee } from 'renderer/screens/store/store.slice';

function Header() {
  const { pathname } = useLocation();
  const dispatch = useAppDispatch();
  const naviage = useNavigate();
  // SET CURRENCY IN STATE
  const currency = DecoratedPrice(100);
  const [exit, setExit] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const employee = useAppSelector((state) => state.store.employee);
  const thisTerminal = useAppSelector((state) => state.store.terminal) as any;
  const setOpenShift = useContext(OpenShitDispatchContext);
  const { customer, customerLoyalty } = useAppSelector(
    (state) => state.customer,
  );
  const [addressesModal, setAddressesModal] = useState(false);
  const [phoneModal, setPhoneModal] = useState(false);
  const advanceDeliveryAddressPromptedRef = useRef<string | null>(null);
  const orderType = useAppSelector((state) => state.cart.orderType);
  const isAdvancedOrder = useAppSelector((state) => state.menu.isAdvancedOrder);
  const advancedOrderScheduledAtUtc = useAppSelector(
    (state) => state.menu.advancedOrderScheduledAtUtc,
  );
  const { parkedId } = useAppSelector((state) => state.store);

  const [dropDown, setDropDown] = useState(false);
  const [advanceUpcomingCount, setAdvanceUpcomingCount] = useState(0);
  const cart = useAppSelector((state) => state.cart);

  const { customerDisplay, enableLoyalty } = useAppSelector(
    (state) => state.store.internalSetting,
  );
  const {
    sendAdvanceOrderToKitchenAuto,
    advanceOrderBellUrgentRepeat,
    advanceOrderBellUrgentWithinMinutes,
    advanceOrderBellUrgentChimeCount,
  } = useAppSelector((state) => state.store.internalSetting);
  const { refresh } = useAppSelector((state) => state.history);
  const [fetchAdvanceOrdersList] = useLazyAdvanceOrdersListQuery();
  const [updateOrderArrayPreparationStatus] =
    useUpdateOrderArrayPreparationStatusMutation();

  const ResetState = () => {
    dispatch(resetModifierState());
    dispatch(resetVariantState());
    dispatch(resetProductState());
  };

  const phone: any =
    customer?.phoneNumber && customer.phoneNumber.trim() !== ''
      ? customer.phoneNumber.startsWith('+')
        ? customer.phoneNumber.substring(1)
        : customer.phoneNumber
      : null;
  const validPhone = phone?.length > 5;
  const { data: customerData } = useFetchCustomersQuery(
    validPhone
      ? {
          page: 1,
          pageSize: 1,
          searchQuery: phone,
        }
      : skipToken,
    { refetchOnMountOrArgChange: true },
  );

  useEffect(() => {
    if (!thisTerminal.isMaster && thisTerminal) {
      const socket = socketConnection(thisTerminal?.ipAddress);
      socket.on('close-shift', async () => {
        if (!thisTerminal.isMaster) {
          dispatch(
            setEmployee({
              id: '',
              name: '',
            }),
          );
          dispatch(setActiveOrder(0));
          setOpenShift(false);
        }
      });
    }
  }, [thisTerminal]);

  useEffect(() => {
    if (customerData && customer.phoneNumber) {
      dispatch(
        setCustomerLoyalty({
          loyaltyPoints: customerData?.response?.items[0]?.points,
          tier: customerData?.response?.items[0]?.loyaltyTierId,
          isLoyal: customerData?.response?.items[0]?.isLoyal,
          loyaltyColor: customerData?.response?.items[0]?.loyaltyTierName,
        }),
      );
      if (!customer.firstName) {
        dispatch(
          setCustomer({
            firstName: customerData?.response?.items[0]?.firstName,
            lastName: customerData?.response?.items[0]?.lastName,
            phoneNumber: customerData?.response?.items[0]?.phoneNumber,
            email: customerData?.response?.items[0]?.email,
            address:
              customerData?.response?.items[0]?.customerAddresses[0]?.address +
              ' ' +
              customerData?.response?.items[0]?.customerAddresses[0]?.city
                ?.name,
            recordId: customerData?.response?.items[0]?.recordId,
            customerId: customerData?.response?.items[0]?.id,
          }),
        );
      }
    } else {
      dispatch(
        setCustomerLoyalty({
          loyaltyPoints: 0,
          tier: '',
          isLoyal: false,
          loyaltyColor: '',
        }),
      );
    }
    if (
      customer.phoneNumber.length > 5 &&
      orderType === 2 &&
      parkedId === 0 &&
      !customer.address
    ) {
      setAddressesModal(true);
    }
  }, [customerData, customer.phoneNumber, orderType, isAdvancedOrder]);

  useEffect(() => {
    if (customerDisplay) {
      socketInternal.emit(UPDATE_CLIENT_CART, {
        cart,
        enableLoyalty,
        customer: { ...customerLoyalty },
      });
    }
  }, [cart, customerLoyalty, enableLoyalty]);

  const MENU = [
    {
      icon: home,
      activeIcon: homeWhite,
      label: STRINGS.home,
      url: APP_ROUTES.menuFullPath,
      onClick: () => ResetState(),
      width: 'w-[50px] md:w-[60px] lg:w-[70px]',
    },
    {
      icon: status,
      activeIcon: statusWhite,
      label: STRINGS.status,
      url: APP_ROUTES.orderStatusFull,
      width: 'w-[50px] md:w-[65px] lg:w-[80px]',
    },
    {
      icon: reports,
      activeIcon: reportsWhite,
      label: STRINGS.reports,
      url: APP_ROUTES.xzReportFull,
      width: 'w-[50px] md:w-[60px] lg:w-[70px]',
    },
    {
      icon: history,
      activeIcon: historyWhite,
      label: STRINGS.advanceOrders,
      url: APP_ROUTES.advanceOrdersFull,
      width: 'w-[90px] md:w-[110px] lg:w-[130px]',
      badgeCount: advanceUpcomingCount,
    },
    {
      icon: history,
      activeIcon: historyWhite,
      label: STRINGS.history,
      url: APP_ROUTES.historyFull,
      width: 'w-[50px] md:w-[60px] lg:w-[70px]',
    },
    {
      icon: customers,
      activeIcon: customersWhite,
      label: STRINGS.customer,
      url: APP_ROUTES.customerFull,
      width: 'w-[50px] md:w-[60px] lg:w-[70px]',
    },
  ];

  useEffect(() => {
    if (pathname === '/protected/print-reciept') {
      dispatch(setRefresh(true));
    } else if (pathname !== '/protected/print-reciept' && refresh === true) {
      dispatch(setRefresh(false));
      dispatch(resetCart());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    setCurrenyinStore();
    if (customerDisplay) {
      window.app.createCDSScreen();
    }
    const setCustomLoyaltyTerm = async () => {
      const term = await window.app.getFromStorage('Loyalty_Key');
      dispatch(setLoyaltyTerm(term));
    };
    setCustomLoyaltyTerm();
  }, []);

  useEffect(() => {
    const unsub = window.app.onFullScreenChange((flag) => {
      setIsFullScreen(Boolean(flag));
    });
    void window.app.getFullScreen().then(
      (fs) => setIsFullScreen(Boolean(fs)),
      () => setIsFullScreen(false),
    );
    return () => unsub();
  }, []);

  const setCurrenyinStore = async () => {
    const currency = await window.app.getFromStorage('currency');
    dispatch(setCurrency(currency));
  };

  const getSelectedPath = () => {
    if (pathname.includes(APP_ROUTES.advanceOrders)) {
      return STRINGS.advanceOrders;
    }
    if (pathname.includes(APP_ROUTES.menu)) {
      return STRINGS.home;
    }
    if (pathname.includes(APP_ROUTES.xzReport)) {
      return STRINGS.reports;
    }
    if (pathname.includes(APP_ROUTES.orderStatus)) {
      return STRINGS.status;
    }
    if (pathname.includes(APP_ROUTES.notifications)) {
      return STRINGS.notification;
    }

    if (pathname.includes(APP_ROUTES.history)) {
      return STRINGS.history;
    }
    if (pathname.includes(APP_ROUTES.customer)) {
      return STRINGS.customer;
    }
    return '';
  };

  const handleSignOut = () => {
    setDropDown(false);
    dispatch(
      setEmployee({
        name: '',
        id: '',
        role: '',
      }),
    );
  };

  useEffect(() => {
    let cancelled = false;
    let running = false;
    const checkAdvanceOrders = async () => {
      if (running || cancelled) return;
      running = true;
      try {
        const response: any = await fetchAdvanceOrdersList({}).unwrap();
        const rows = Array.isArray(response) ? response : [];

        const now = Date.now();
        const nextFortyFiveMinutes = now + 45 * 60 * 1000;

        const upcomingInNextHalfHour = rows.filter((order: any) => {
          const scheduledTs = moment
            .utc(order?.advanceOrderTime || '')
            .local()
            .valueOf();

          if (!Number.isFinite(scheduledTs)) return false;
          const inWindow =
            scheduledTs >= now && scheduledTs <= nextFortyFiveMinutes;
          return inWindow && order?.status === ORDER_TPYE_INTERNAL.parkOrder;
        });
        setAdvanceUpcomingCount(upcomingInNextHalfHour.length);

        const parkedUpcoming = upcomingInNextHalfHour.filter(
          (order: any) =>
            Number(order?.status) === Number(ORDER_TPYE_INTERNAL.parkOrder),
        );

        if (parkedUpcoming.length === 0) return;

        let minMsUntilSlot = Infinity;
        for (const order of parkedUpcoming) {
          const scheduledTs = moment
            .utc(order?.advanceOrderTime || '')
            .local()
            .valueOf();
          if (!Number.isFinite(scheduledTs)) continue;
          const delta = scheduledTs - now;
          if (delta >= 0 && delta < minMsUntilSlot) {
            minMsUntilSlot = delta;
          }
        }
        if (!Number.isFinite(minMsUntilSlot)) {
          minMsUntilSlot = 0;
        }

        const urgentWindowMs = Math.max(
          60 * 1000,
          (advanceOrderBellUrgentWithinMinutes || 1) * 60 * 1000,
        );
        const baseChimes = Math.max(
          1,
          Math.min(10, Math.floor(advanceOrderBellUrgentChimeCount || 3)),
        );

        const inUrgentWindow =
          advanceOrderBellUrgentRepeat && minMsUntilSlot <= urgentWindowMs;

        const nowMin = new Date();
        const minutes = nowMin.getMinutes();
        const isOnFiveMinuteBoundary = minutes % 5 === 0;
        if (isOnFiveMinuteBoundary) {
          if (inUrgentWindow) {
            const stepMs = 30 * 1000;
            const bonusChimes = Math.min(
              5,
              Math.max(
                0,
                Math.floor((urgentWindowMs - minMsUntilSlot) / stepMs),
              ),
            );
            const totalPlays = Math.min(15, baseChimes);
            await playAudioSequence(totalPlays);
          } else {
            await playAudio();
          }
        }

        if (!sendAdvanceOrderToKitchenAuto) return;

        const orderIds = parkedUpcoming
          .map((order: any) => Number(order?.id))
          .filter((id: number) => Number.isFinite(id));
        if (orderIds.length === 0) return;

        await updateOrderArrayPreparationStatus({
          orderIds: orderIds as any,
          orderPreparationStatus: ORDER_PREPARATION_STATUS.IN_KITCHEN,
          employeeId: employee?.id,
          isPark: true,
        }).unwrap();
      } catch {
        setAdvanceUpcomingCount(0);
        // no-op: background scheduler should not interrupt UI
      } finally {
        running = false;
      }
    };

    checkAdvanceOrders();
    const timer = setInterval(checkAdvanceOrders, 60 * 1000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [
    employee?.id,
    fetchAdvanceOrdersList,
    sendAdvanceOrderToKitchenAuto,
    advanceOrderBellUrgentRepeat,
    advanceOrderBellUrgentWithinMinutes,
    advanceOrderBellUrgentChimeCount,
    updateOrderArrayPreparationStatus,
  ]);

  return (
    <>
      <header
        className="bg-white shadow-md border-t border-gray-200 relative h-[7vh] flex items-center"
        style={{ zIndex: 100 }}
      >
        <nav className="w-full h-full">
          <div className="flex justify-between items-stretch px-2 md:px-4 h-full">
            <div className="flex items-center justify-center flex-shrink-0 self-center">
              <img
                src={brandLogo}
                alt="Flowbite Logo"
                className=" w-[150px] object-contain"
              />
            </div>
            <div className="flex items-center gap-1 md:gap-2 lg:gap-4 order-2 w-auto flex-shrink-0">
              {/* Customer Module — only on menu screens */}
              {pathname.includes('menu') ? (
                <div className="relative w-[180px] md:w-[270px] flex-shrink-0 self-stretch">
                  {customer.firstName ? (
                    <div className="flex items-center justify-between gap-2 bg-primary/10 pl-2 md:pl-3 h-full py-1 w-full">
                      <div className="flex flex-col items-start min-w-0">
                        <span className="text-md font-semibold text-primary leading-tight truncate max-w-[90px] md:max-w-[150px]">
                          {`${customer.firstName} ${customer.lastName}`}
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          if (!cart.isParkOrderAsComplete) {
                            naviage(
                              `/protected/customer/history/${customer?.customerId}`,
                              {
                                state: {
                                  customer: customer,
                                },
                              },
                            );
                            setDropDown(false);
                          }
                        }}
                        title="Customer History"
                        className="flex items-center rounded-md justify-center bg-primary hover:bg-primary/80 px-2 md:px-3 h-full transition-all duration-200 flex-shrink-0"
                      >
                        <img
                          src={historyWhite}
                          alt="history"
                          className="h-8 w-8"
                        />
                      </button>
                      <button
                        onClick={() => {
                          if (!cart.isParkOrderAsComplete) {
                            dispatch(
                              setCustomer({
                                firstName: '',
                                lastName: '',
                                email: '',
                                phoneNumber: '',
                                address: '',
                                recordId: '',
                                customerId: null,
                              }),
                            );
                          }
                        }}
                        title="Remove Customer"
                        className="flex items-center rounded-md justify-center bg-red-100 hover:bg-red-200 text-red-500 px-2 md:px-3 h-full transition-all duration-200 flex-shrink-0"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-4 w-4 md:h-5 md:w-5"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path
                            fillRule="evenodd"
                            d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        if (!cart.isParkOrderAsComplete) {
                          setDropDown(false);
                          setPhoneModal(true);
                        }
                      }}
                      className="flex items-center justify-center gap-1 md:gap-2 bg-primary/10 hover:bg-primary/20 w-full h-full px-2 md:px-3 transition-all duration-200 whitespace-nowrap"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4 md:h-5 md:w-5 text-primary"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
                        />
                      </svg>
                      <span className="text-xs md:text-sm font-medium text-primary hidden md:inline">
                        Add Customer
                      </span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="w-[180px] md:w-[270px] flex-shrink-0 self-stretch" />
              )}

              <div className="relative">
                <div
                  className={`flex flex-row items-center ${pathname.includes('profile') ? 'bg-primary text-white' : 'text-primary'} py-1 md:py-2 px-1 rounded cursor-pointer`}
                  onClick={() => {
                    if (!cart.isParkOrderAsComplete) setDropDown(!dropDown);
                  }}
                >
                  <span className="text-[10px] md:text-xs font-medium hidden sm:inline">
                    {employee?.name || 'Adam'}
                  </span>
                  <img
                    src={pathname.includes('profile') ? userWhite : user}
                    alt="user"
                    className="w-6 h-6 md:w-7 md:h-7 lg:w-8 lg:h-8"
                  />
                </div>
                {dropDown && (
                  <div className="absolute bg-white shadow-lg rounded-md z-50 w-[140px] text-center left-[-40px] cursor-pointer">
                    <div
                      onClick={() => {
                        naviage(APP_ROUTES.profileFull);
                        setDropDown(false);
                      }}
                      className="w-[140px] px-[12px] py-2 border-b-2 border-grey-light hover:bg-green-200"
                    >
                      {STRINGS.profile}
                    </div>
                    <div
                      className="px-[12px] py-2 hover:bg-green-200"
                      onClick={handleSignOut}
                    >
                      {STRINGS.signOut}
                    </div>
                  </div>
                )}
              </div>
              <Link
                to={cart.isParkOrderAsComplete ? '#' : APP_ROUTES.settingsFull}
              >
                <img
                  src={pathname.includes('settings') ? settingsWhite : settings}
                  alt="user"
                  onClick={() => {
                    setDropDown(false);
                  }}
                  className={`w-6 h-6 md:w-7 md:h-7 lg:w-8 lg:h-8 ${pathname.includes('settings') ? `bg-primary rounded` : ''}`}
                />
              </Link>
              <button
                type="button"
                title={
                  isFullScreen
                    ? STRINGS.fullScreenExit
                    : STRINGS.fullScreenEnter
                }
                aria-label={
                  isFullScreen
                    ? STRINGS.fullScreenExit
                    : STRINGS.fullScreenEnter
                }
                aria-pressed={isFullScreen}
                className="p-0 border-0 bg-transparent cursor-pointer flex items-center justify-center"
                onClick={async () => {
                  setDropDown(false);
                  try {
                    const next = await window.app.toggleFullScreen();
                    setIsFullScreen(Boolean(next));
                  } catch {
                    // ignore
                  }
                }}
              >
                <img
                  src={isFullScreen ? fullscreenExitWhite : fullscreenEnter}
                  alt=""
                  className={`w-6 h-6 md:w-7 md:h-7 lg:w-8 lg:h-8 ${isFullScreen ? 'bg-primary rounded' : ''}`}
                />
              </button>
              <div
                onClick={() => {
                  setExit(true);
                  setDropDown(false);
                }}
                aria-hidden
                className="cursor-pointer"
              >
                <img
                  src={logout}
                  alt="logout"
                  className="w-6 h-6 md:w-7 md:h-7 lg:w-8 lg:h-8"
                />
              </div>
            </div>
            <div className="flex flex-row gap-1 md:gap-2 lg:gap-4 flex-1 justify-center items-stretch min-w-0 overflow-x-auto self-stretch">
              <ul className="flex flex-row gap-1 md:gap-2 lg:gap-4 h-full items-stretch">
                {MENU.map(
                  ({
                    icon,
                    label,
                    url,
                    onClick,
                    width,
                    activeIcon,
                    badgeCount,
                  }) => (
                    <li
                      key={label}
                      className="flex-shrink-0 flex items-stretch"
                    >
                      <Link
                        unstable_viewTransition
                        to={cart.isParkOrderAsComplete ? '#' : url}
                        className="flex items-stretch"
                        onClick={() => {
                          setDropDown(false);
                          if (pathname.includes(APP_ROUTES.customer)) {
                            dispatch(setTempPhoneNumber(''));
                          }
                          if (onClick) onClick();
                        }}
                      >
                        <div
                          className={`relative flex flex-col items-center justify-center px-1 md:px-2 ${width} ${getSelectedPath() === label ? 'bg-primary text-white' : 'text-primary'} transition-all `}
                        >
                          {Number(badgeCount || 0) > 0 ? (
                            <span className="absolute right-[35px] top-0.5 inline-flex min-h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
                              {badgeCount}
                            </span>
                          ) : null}
                          <img
                            src={
                              getSelectedPath() === label ? activeIcon : icon
                            }
                            alt={label}
                            className="h-[20px] md:h-[24px] lg:h-[28px] xl:h-[28px] max-[1400px]:h-[25px]"
                          />
                          <span className="text-[10px] md:text-xs lg:text-sm whitespace-nowrap">
                            {label}
                          </span>
                        </div>
                      </Link>
                    </li>
                  ),
                )}
              </ul>
            </div>
          </div>
        </nav>
        {exit && <ConfirmExitModal onCloseModal={() => setExit(false)} />}
        {phoneModal && (
          <PhoneNumberModal onCloseModal={() => setPhoneModal(false)} />
        )}
      </header>

      {/* Render modals outside the header using Portal */}
      {addressesModal &&
        createPortal(
          <AddressModal
            onClose={() => {
              setAddressesModal(false);
            }}
          />,
          document.body,
        )}
    </>
  );
}

export default Header;
