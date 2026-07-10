import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { showAlert } from 'renderer/utils/alert';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import { NetworkContext } from 'renderer/lib/context/NetworkInfoContext';
import moment from 'moment';
import { getTaxesList } from 'utils/helper';
import { socketInternal } from 'renderer/lib/socket';
import { ORDER_COMPLETE } from 'utils/SocketEvents';
import {
  ORDER_PAID,
  ORDER_PREPARATION_STATUS,
  ORDER_SOURCE,
  ORDER_TPYE_INTERNAL,
  ORDER_TYPE,
  PAYMENT_METHOD_TYPE,
} from 'utils/types';
import createOrder from 'renderer/screens/order/helper.order';
import { setCustomer, setCustomerLabel } from 'renderer/screens/customer/customer.slice';
import { setNoOfReprints, setOrderId, setParkedOrderId } from 'renderer/screens/store/store.slice';
import { resetCart, setIsParkOrderAsComplete } from '../cart.slice';
import { setActiveTerminal, setTerminals } from 'renderer/screens/paymentGateway/paymentGateway.slice';
import { setAdvancedOrderFlow, setPaidAdvanceParkedModify } from 'renderer/screens/menu/menu.slice';
import { onPrintKicthenOrder, PrintOrderDetailsByOrderId } from 'renderer/screens/parkOrders/unpark.helper';
import { ORDER_SOURCE_TYPE } from '../constant';
import { CartItemState } from '../types';
import {
  useAdvancePaidModifyCheckoutMutation,
  usePostNewOrderMutation,
  usePrintLastOrderQuery,
  usePrintOrderByOrderDetailsMutation,
  useUpdateOrderCodeMutation,
  useUpdateReprintCountByOrderMutation,
} from 'renderer/hooks/masterSlaveHooksSlices/order/order.api';
import {
  useKitchPrinterMutation,
  usePrintOrderByIdMutation,
  usePrintersListQuery,
} from 'renderer/hooks/masterSlaveHooksSlices/printer/printer.api';
import {
  useLazyGetTerminalConfigsQuery,
  TerminalConfig,
} from 'renderer/hooks/masterSlaveHooksSlices/paymentTerminal/paymentTerminal.api';
import { useSyncLoyaltyPointsMutation } from 'renderer/screens/loyalty/loyalty.api';
import useEarnLoyaltyPoints from 'renderer/hooks/useEarnLoyaltyPoints';
import useRedeemLoyaltyPoints from 'renderer/hooks/useLoyaltyRedeemPoints';

export function useCartFooterLogic() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const isNetworkOnline = useContext(NetworkContext);

  // ── UI state ──────────────────────────────────────────────────────────────
  const [disable, setDisable] = useState(false);
  const [labelModal, setLabelModal] = useState(false);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [moreModalVisible, setMoreModalVisible] = useState(false);
  const [advancePhoneModalOpen, setAdvancePhoneModalOpen] = useState(false);
  const [advanceAddCustomerOpen, setAdvanceAddCustomerOpen] = useState(false);
  const [advanceScheduleOpen, setAdvanceScheduleOpen] = useState(false);
  const [showTerminalModal, setShowTerminalModal] = useState(false);
  const [gatewayPendingPaymentType, setGatewayPendingPaymentType] = useState<number | null>(null);

  // ── Selectors ─────────────────────────────────────────────────────────────
  const {
    totalAmount, mergedItems: cartItems, cartItems: testParkItems,
    parkItems, paymentMethod, tax, discount, subTotal,
    orderType, tip, charges, notes, deliveryNotes, pickupTime,
    orderSourceType, loyaltyDiscounts, customDeliveryCharges,
    loyaltyPointsUsed, totalWithTip, totalItems,
  } = useAppSelector((state) => state.cart);

  const { terminal, employee, store, tenantId, orderId, parkedId, paymentMethods } =
    useAppSelector((state) => state.store);

  const { useKitchenPrinter, kitchenPrinterPark, usePaymentGateway,
    customerLabelState, customerDisplay, defaultPrints } =
    useAppSelector((state) => state.store.internalSetting);

  const storeId = useAppSelector((state) => state.store.store.id);
  const gwTerminals = useAppSelector((state) => state.paymentGateway.terminals);
  const { customer, customerLabel } = useAppSelector((state) => state.customer);
  const guestPhoneNumber = useAppSelector((state) => state.customer.guestPhoneNumber);
  const paidAdvanceParkedModify = useAppSelector((state) => state.menu.paidAdvanceParkedModify);
  const advancedOrderScheduledAtUtc = useAppSelector((state) => state.menu.advancedOrderScheduledAtUtc);
  const isAdvancedOrder = useAppSelector((state) => state.menu.isAdvancedOrder);

  // ── Mutations & queries ───────────────────────────────────────────────────
  const [postNewOrder] = usePostNewOrderMutation();
  const [kitchenPrint] = useKitchPrinterMutation();
  const [printThisOrder] = usePrintOrderByIdMutation();
  const [printerDataGenerator] = usePrintOrderByOrderDetailsMutation();
  const [printRecount] = useUpdateReprintCountByOrderMutation();
  const [updateOrderCode] = useUpdateOrderCodeMutation();
  const [advancePaidModifyCheckout] = useAdvancePaidModifyCheckoutMutation();
  const [syncLoyalty] = useSyncLoyaltyPointsMutation();
  const [fetchTerminalConfigs] = useLazyGetTerminalConfigsQuery();
  const { data: lastOrder } = usePrintLastOrderQuery(0, { refetchOnMountOrArgChange: true });
  const { data: kitchenPrintersList } = usePrintersListQuery({}, { refetchOnMountOrArgChange: true });

  // ── Loyalty ───────────────────────────────────────────────────────────────
  const { discountSavedValue, savedByFreeItems } = useRedeemLoyaltyPoints();
  const { calculatePoints } = useEarnLoyaltyPoints();
  const earnedPoints = calculatePoints();

  // ── Computed values ───────────────────────────────────────────────────────
  const { priceExclusiveTax } = store.config;

  const calculatedTotalAmount =
    orderType === ORDER_TYPE.Delivery && orderSourceType === ORDER_SOURCE_TYPE.POS
      ? store.deliveryCharges + totalWithTip
      : totalWithTip;

  const amountDueForPayment = calculatedTotalAmount - discountSavedValue;

  const priceDifference =
    paidAdvanceParkedModify != null
      ? amountDueForPayment - paidAdvanceParkedModify.baselineTotal
      : null;

  const advanceDueInSlot = (() => {
    if (!advancedOrderScheduledAtUtc || String(advancedOrderScheduledAtUtc).trim().length === 0) return false;
    const ts = moment.utc(advancedOrderScheduledAtUtc).valueOf();
    return Number.isFinite(ts) && ts <= Date.now() + 45 * 60 * 1000;
  })();

  const resolvePreprationStatus = () => {
    if (advanceDueInSlot) {
      return orderType === ORDER_TYPE.Pickup
        ? ORDER_PREPARATION_STATUS.NEW_ORDER
        : ORDER_PREPARATION_STATUS.IN_KITCHEN;
    }
    if (orderType === ORDER_TYPE.Pickup) return ORDER_PREPARATION_STATUS.NEW_ORDER;
    const allParkItemsPaid = parkedId !== 0 && Object.values(testParkItems).every(
      (p: CartItemState) => p.remainingQuantity === 0,
    );
    return !allParkItemsPaid
      ? ORDER_PREPARATION_STATUS.IN_KITCHEN
      : ORDER_PREPARATION_STATUS.READY_TO_COLLECT;
  };

  const resolveIsParkOrder = () => (advanceDueInSlot ? false : parkedId !== 0);

  // ── Payment gateway terminal init ─────────────────────────────────────────
  useEffect(() => {
    if (!usePaymentGateway || !storeId) return;
    fetchTerminalConfigs({ storeId })
      .unwrap()
      .then((terminals) => dispatch(setTerminals(terminals)))
      .catch(() => {});
  }, [usePaymentGateway, storeId]);

  // ── Helpers ───────────────────────────────────────────────────────────────
  const resetAfterOrder = () => {
    dispatch(setIsParkOrderAsComplete(false));
    dispatch(setPaidAdvanceParkedModify(null));
    dispatch(setCustomerLabel(''));
    dispatch(resetCart());
    dispatch(setCustomer({
      firstName: '', lastName: '', phoneNumber: '',
      address: '', email: '', recordId: '', customerId: null,
    }));
  };

  const advanceOrderId = () => {
    if (parkedId === 0) dispatch(setOrderId(orderId + 1));
    else {
      dispatch(setParkedOrderId(0));
      dispatch(setNoOfReprints(0));
    }
  };

  const buildPayment = (paymentType: number, paidAmount: number) => {
    const selectedMethod = paymentMethods.find((m) => m.type === paymentType);
    return {
      paymentMethodId: selectedMethod?.id ?? 0,
      paymentMethodName: selectedMethod?.name ?? '',
      paymentMethodType: selectedMethod?.type ?? 0,
      totalAmount: calculatedTotalAmount - tip - (customDeliveryCharges || 0),
      deliveryCharges:
        orderType === ORDER_TYPE.Delivery && orderSourceType === ORDER_SOURCE_TYPE.POS
          ? store.deliveryCharges
          : 0,
      customDeliveryCharges: orderType === ORDER_TYPE.Delivery ? customDeliveryCharges || 0 : 0,
      subTotal, tax, tip, discount,
      changedAmount: 0,
      paidAmount,
      isRefunded: 0,
    };
  };

  // ── Action handlers ───────────────────────────────────────────────────────
  const onPrintLastOrder = async (id?: number) => {
    const orderId = id ?? (lastOrder?.length ? lastOrder[0]?.id : null);
    if (!orderId) return;
    await PrintOrderDetailsByOrderId({
      orderId,
      storeAddress: store.address,
      employee,
      isDuplicate: !id,
      isMasterDevice: (terminal as any)?.isMaster,
      kitchenPrint,
      printThisOrder,
      printRecount,
      printerDataGenerator,
      priceExclusiveTax,
    });
  };

  const onCreateOrder = (
    status: (typeof ORDER_TPYE_INTERNAL)[keyof typeof ORDER_TPYE_INTERNAL],
    isForPark?: boolean,
  ) => {
    setDisable(true);
    const payment = {
      paymentMethodId: paymentMethod?.id,
      paymentMethodName: paymentMethod?.name,
      paymentMethodType: paymentMethod?.type,
      totalAmount,
      deliveryCharges:
        orderSourceType === ORDER_SOURCE_TYPE.POS && orderType === ORDER_TYPE.Delivery
          ? store.deliveryCharges
          : 0,
      customDeliveryCharges: orderType === ORDER_TYPE.Delivery ? customDeliveryCharges : 0,
      subTotal, tax, tip, discount,
      changedAmount: 0,
      paidAmount: 0,
      isRefunded: 0,
    };

    createOrder({
      postNewOrder, notes, deliveryNotes,
      userInfo: { userId: employee.id, userName: employee.name, terminalId: terminal.id, terminalName: terminal.name },
      charges, pickupTime, cartItems, parkItems, store, payment, orderType, tenantId, loyaltyDiscounts,
      customerPhone: paymentMethod?.type === PAYMENT_METHOD_TYPE.CASH ? '' : guestPhoneNumber,
      customer, status, source: ORDER_SOURCE.POS,
      isPaid: ORDER_PAID.false, preprationStatus: ORDER_PREPARATION_STATUS.IN_KITCHEN,
      salesOrderId: '', reason: '', isRefunded: false, isParkOrder: true, customerLabel,
      isOrderRefunded: false, code: parkedId === 0 ? orderId?.toString() : parkedId.toString(),
    })
      .then(async (thisOrder: any) => {
        const order = thisOrder?.data ?? {};
        setDisable(false);
        advanceOrderId();
        onPrintLastOrder(order?.id);
        if (kitchenPrinterPark && useKitchenPrinter && !isForPark) {
          onPrintKicthenOrder({
            orderId: order?.id, parkItems,
            employee: { id: employee.id, name: employee.name },
            customer, kitchenPrintersList, order,
          });
        }
        if (order?.id) await updateOrderCode({});
        dispatch(setCustomerLabel(''));
        dispatch(resetCart());
        dispatch(setCustomer({
          firstName: '', lastName: '', phoneNumber: '',
          address: '', email: '', recordId: '', customerId: null,
        }));
      })
      .catch((err: any) => {
        setDisable(false);
        showAlert(err?.message || 'Failed to place order. Please try again.');
      });
  };

  const onParkOrder = () => {
    if (orderType === ORDER_TYPE.Delivery && customer.recordId === '') {
      showAlert('PLEASE SELECT CUSTOMER BEFORE PLACING DELIVERY ORDER!');
      return;
    }
    if (orderType === ORDER_TYPE.Delivery && !customer.address) {
      setAddressModalOpen(true);
      return;
    }
    if (orderType === ORDER_TYPE.Collection && customer.phoneNumber === '' && parkedId === 0 && customerLabelState) {
      setLabelModal(true);
      return;
    }
    onCreateOrder(ORDER_TPYE_INTERNAL.confirmOrder);
  };

  const runOrderSuccess = async (thisOrder: { data?: any }, successAmount: number) => {
    const order = thisOrder?.data ?? {};
    setDisable(false);
    advanceOrderId();

    if (earnedPoints) {
      syncLoyalty({ loyaltyNumber: customer.phoneNumber, action: 'add', points: earnedPoints, reason: 'Earned From POS', storeId: store.id, orderExternalId: order?.externalId });
    }
    if (loyaltyPointsUsed) {
      syncLoyalty({
        loyaltyNumber: customer.phoneNumber, action: 'remove', points: loyaltyPointsUsed,
        reason: 'Redeemed On POS', orderId: null, storeId: store.id,
        loyaltySaving: discountSavedValue + savedByFreeItems,
        loyaltySpending: totalAmount - (discountSavedValue + savedByFreeItems),
        orderExternalId: order?.externalId,
      });
    }

    dispatch(setIsParkOrderAsComplete(true));
    if (order?.id) {
      updateOrderCode({});
      printRecount({ orderId: order?.id });
    }

    if (customerDisplay) {
      socketInternal.emit(ORDER_COMPLETE, {
        paid: calculatedTotalAmount,
        change: 0,
        loyaltySaved: savedByFreeItems + discountSavedValue,
      });
    }

    const storeDataJSON = await window.app.getFromStorage('store-config');
    const storeData = JSON.parse(storeDataJSON);
    const taxes = getTaxesList({ items: testParkItems }) || {};
    const logoUrl = await window.app.getLocalURL({ type: 'logo' });
    const customerPayload =
      customer.phoneNumber === ''
        ? { name: 'Guest Customer', phoneNumber: '-', address: '' }
        : {
            name: `${customer.firstName} ${customer.lastName}`,
            phoneNumber: customer.phoneNumber,
            address: customer.address || '---',
          };

    PrintOrderDetailsByOrderId({
      templateData: {
        products: Object.values(cartItems as any),
        taxes,
        defaultPrints,
        payment: {
          total: totalAmount, subTotal, tax, discount,
          paidAmount: successAmount, tip,
          deliveryCharges: customDeliveryCharges,
          changedAmount: 0, totalWithTip,
          netChange: priceDifference ?? null,
        },
        paymentMethod: paymentMethod?.name,
        order: order as any,
        address: store?.address,
        employee,
        taxInvoiceNumber: null,
        logoUrl,
        receipt: 'cashier_name' in storeData.reciept ? storeData.reciept : null,
        customer: customerPayload,
        fromDb: false,
        vatNumber: storeData.vat_number,
        isDuplicate: false,
      },
      isMasterDevice: terminal?.isMaster,
      kitchenPrint,
      printThisOrder,
      printerDataGenerator,
      printRecount,
      priceExclusiveTax: store?.config?.priceExclusiveTax ?? false,
      isEmail: false,
    });

    resetAfterOrder();
    navigate(APP_ROUTES.menuFullPath);
  };

  const onPay = async (paymentType: number, gatewayTerminalId?: number) => {
    if (!isNetworkOnline && (earnedPoints || loyaltyPointsUsed)) {
      showAlert("Loyalty Can't be used Offline. Connect to Internet or Turn off Loyalty in Settings");
      return;
    }

    // Advance-paid order being modified: negative difference means items were removed
    // and the customer is owed money back; positive/zero means more (or nothing) is due.
    const isAdvanceModifyRefund =
      paidAdvanceParkedModify != null &&
      priceDifference != null &&
      priceDifference < 0;

    const needsGatewayTerminal =
      usePaymentGateway &&
      (paymentType === PAYMENT_METHOD_TYPE.DIGITAL || isAdvanceModifyRefund);

    let resolvedTerminalConfig: TerminalConfig | undefined;
    if (needsGatewayTerminal) {
      if (gwTerminals.length === 0) {
        showAlert('No active payment terminals found. Please check settings.');
        return;
      }
      // If there's more than one terminal, always ask which one to use.
      const terminalId =
        gatewayTerminalId ??
        (gwTerminals.length === 1 ? gwTerminals[0].id : null);
      if (terminalId === null) {
        setGatewayPendingPaymentType(paymentType);
        setShowTerminalModal(true);
        return;
      }
      dispatch(setActiveTerminal(terminalId));
      resolvedTerminalConfig = gwTerminals.find(
        (t) => Number(t.id) === Number(terminalId) || Number(t.terminalId) === Number(terminalId),
      );
    }

    // ── Gateway amount/direction ────────────────────────────────────────────
    let gatewayPaymentAmount: number | undefined;
    let isGatewayRefund = false;

    if (paidAdvanceParkedModify != null && priceDifference != null) {
      if (isAdvanceModifyRefund) {
        isGatewayRefund = true;
        if (resolvedTerminalConfig) {
          gatewayPaymentAmount = Math.round(Math.abs(priceDifference) * 100) / 100;
        }
      } else if (priceDifference > 0 && resolvedTerminalConfig) {
        gatewayPaymentAmount = Math.round(priceDifference * 100) / 100;
      }
    } else if (resolvedTerminalConfig) {
      gatewayPaymentAmount = Math.round(calculatedTotalAmount * 100) / 100;
    }

    const payment = buildPayment(paymentType, calculatedTotalAmount);
    const sharedOrderArgs = {
      notes, deliveryNotes,
      userInfo: { userId: employee.id, userName: employee.name, terminalId: terminal.id, terminalName: terminal.name },
      charges, cartItems, parkItems, store, payment, orderType,
      loyaltySaving: discountSavedValue, loyaltyDiscounts, pickupTime, customerLabel, tenantId,
      customerPhone: paymentMethod?.type === PAYMENT_METHOD_TYPE.CASH ? '' : guestPhoneNumber,
      customer, status: ORDER_TPYE_INTERNAL.confirmOrder, source: ORDER_SOURCE.POS,
      isPaid: ORDER_PAID.true, preprationStatus: resolvePreprationStatus(),
      salesOrderId: '', reason: '', isRefunded: false,
      isParkOrder: resolveIsParkOrder(), isOrderRefunded: false,
      code: parkedId === 0 ? orderId?.toString() : parkedId.toString(),
      terminalConfig: resolvedTerminalConfig,
      gatewayPaymentAmount,
      isGatewayRefund,
    };

    if (paidAdvanceParkedModify) {
      if (!paymentMethod) {
        showAlert('Select a payment method.');
        return;
      }
      setDisable(true);
      createOrder({
        postNewOrder: async (payload: any) => {
          const data = await advancePaidModifyCheckout({
            originalOrderId: paidAdvanceParkedModify.orderId,
            order: payload.order,
            orderPayment: payload.orderPayment,
            orderProducts: payload.orderProducts,
            orderCustomer: payload.orderCustomer,
          }).unwrap();
          return { data };
        },
        ...sharedOrderArgs,
      })
        .then(async (thisOrder) => runOrderSuccess(thisOrder as any, calculatedTotalAmount))
        .catch((err: any) => {
          setDisable(false);
          showAlert(err?.message || 'Failed to place order. Please try again.');
        });
      return;
    }

    setDisable(true);
    createOrder({ postNewOrder, ...sharedOrderArgs })
      .then(async (thisOrder) => runOrderSuccess(thisOrder as any, calculatedTotalAmount))
      .catch((err: any) => {
        setDisable(false);
        showAlert(err?.message || 'Failed to place order. Please try again.');
      });
  };

  const onPayOrPlace = (paymentType: number) => {
    if (orderType === ORDER_TYPE.Delivery && customer.recordId === '') {
      showAlert('PLEASE SELECT CUSTOMER BEFORE PLACING DELIVERY ORDER!');
      return;
    }
    if (orderType === ORDER_TYPE.Delivery && !customer.address) {
      setAddressModalOpen(true);
      return;
    }
    onPay(paymentType);
  };

  const onAdvanceOrderClick = () => {
    dispatch(setAdvancedOrderFlow({ active: true, quickKind: 'order' }));
    if (String(customer?.recordId ?? '').trim() !== '') {
      setAdvanceScheduleOpen(true);
    } else {
      setAdvancePhoneModalOpen(true);
    }
  };

  return {
    // data
    totalItems, isAdvancedOrder, paymentMethods, gwTerminals, customer,
    paidAdvanceParkedModify, disable,
    // modal visibility
    labelModal, setLabelModal,
    addressModalOpen, setAddressModalOpen,
    moreModalVisible, setMoreModalVisible,
    advancePhoneModalOpen, setAdvancePhoneModalOpen,
    advanceAddCustomerOpen, setAdvanceAddCustomerOpen,
    advanceScheduleOpen, setAdvanceScheduleOpen,
    showTerminalModal, setShowTerminalModal,
    gatewayPendingPaymentType, setGatewayPendingPaymentType,
    // handlers
    onPay, onParkOrder, onPayOrPlace, onPrintLastOrder, onCreateOrder, onAdvanceOrderClick,
  };
}
