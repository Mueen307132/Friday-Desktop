// import { DecoratedPrice } from 'utils/helper';
import { useEffect, useState } from 'react';
import { showAlert } from 'renderer/utils/alert';
import Button from 'renderer/components/Button';
import { DecoratedPrice } from 'utils/helper';
import { arrowBack, btnClose } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import {
  Customer,
  ORDER,
  ORDER_PREPARATION_STATUS,
  ORDER_SOURCE,
  ORDER_TPYE_INTERNAL,
  OrderProduct,
  PAYMENT_METHOD,
  PAYMENT_METHOD_TYPE,
} from 'utils/types';
import createOrder from 'renderer/screens/order/helper.order';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import RefundWithReason from './RefundWithReason';
import ProductMappingToCartItems, { formatProducts } from '../history.helper';
import { getTaxInvoice } from 'utils/helper/taxing.helper';
import { useLazyDealsDataQuery } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import {
  useLazyOrderByIdQuery,
  usePostNewOrderMutation,
} from 'renderer/hooks/masterSlaveHooksSlices/order/order.api';
import PinInputModal from 'renderer/screens/profile/components/PinInputModal';
import { useLazyVerifyRefundRolesQuery } from 'renderer/hooks/masterSlaveHooksSlices/employee/employee.api';
import {
  useLazyGetTerminalConfigsQuery,
  TerminalConfig,
} from 'renderer/hooks/masterSlaveHooksSlices/paymentTerminal/paymentTerminal.api';
import {
  setActiveTerminal,
  setTerminals,
} from 'renderer/screens/paymentGateway/paymentGateway.slice';
import TerminalSelectionModal from 'renderer/screens/cart/component/TerminalSelectionModal';

function ProductItem({
  product,
  selected,
  onSelect,
  selectedQuantity,
  onChangeVal,
}: {
  product: OrderProduct;
  selected: boolean;
  selectedQuantity: number;
  onSelect: ({
    id,
    internalId,
    qty,
  }: {
    id: number;
    internalId: string;
    qty: number;
  }) => void;
  onChangeVal: ({
    id,
    internalId,
    qty,
    type,
  }: {
    id: number;
    internalId: string;
    qty: number;
    type: string;
  }) => void;
}) {
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);

  const onChange = () => {
    if (product.dealInternalId && product.dealId) {
      onSelect({
        id: product.dealId,
        internalId: product.dealInternalId,
        qty: 1,
      });
    } else if (product.internalId) {
      onSelect({
        id: product.productId,
        internalId: product.internalId,
        qty: 1,
      });
    }
  };
  const setQty = (type: string) => {
    if (
      (type === 'add' && selectedQuantity + 1 <= product.quantity) ||
      (type === 'remove' && selectedQuantity > 1)
    ) {
      if (product.dealInternalId && product.dealId) {
        onChangeVal({
          id: product.dealId,
          internalId: product.dealInternalId,
          qty: selectedQuantity,
          type,
        });
      } else if (product.internalId) {
        onChangeVal({
          id: product.productId,
          internalId: product.internalId,
          qty: selectedQuantity,
          type,
        });
      }
    } else if (type === 'remove' && selectedQuantity === 1) {
      onChange();
    }
  };
  return (
    <div className="w-full border border-gray-2 rounded-lg py-2 px-4">
      <div className="flex justify-between">
        <div className="flex gap-2 items-center">
          <input
            type="checkbox"
            id="checkAll"
            name="checkAll"
            checked={selected}
            onChange={onChange}
            className="w-4 h-4 border-gray-300 rounded-lg cursor-pointer"
          />
          <span>{product?.productName}</span>
          {product.customQty && (
            <span className="font-normal text-sm ">
              {' '}
              ({product.customQty} {product.unitOfMeasure} )
            </span>
          )}
          <span>x{product?.quantity}</span>
        </div>
        <div className="flex items-center">
          {selected && (
            <div className="flex items-center justify-center h-full pr-4">
              <button
                className="border border-2 border-gray-dark px-4 py-1 max-[1400px]:px-3 rounded-lg"
                onClick={() => {
                  setQty('remove');
                }}
                type="button"
              >
                -
              </button>
              <input
                type="text"
                className="w-[30px] text-center border-none"
                value={selectedQuantity}
                readOnly
              />
              <button
                className="border border-2 border-gray-dark px-4 py-1 rounded-lg max-[1400px]:px-3"
                onClick={() => {
                  setQty('add');
                }}
                type="button"
              >
                +
              </button>
            </div>
          )}
          <span>
            {DecoratedPrice(
              parseFloat(product?.discountedPrice?.toString()) +
                (priceExclusiveTax ? product?.tax / product?.quantity : 0),
              false,
            )}
          </span>
        </div>
      </div>
      {product?.dealId && (
        <div>
          {product?.products?.map((item: any) => {
            return (
              <div className="flex justify-between px-8">
                <span>
                  {item.quantity / product.quantity} x {item?.productName}
                </span>
                {/* <span>{item?.price}</span> */}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function IssueRefundModal({
  onCloseModal,
  order,
  refetchOrder,
}: {
  onCloseModal: () => void;
  order: ORDER;
  refetchOrder: () => void;
}) {
  const dispatch = useAppDispatch();
  const [step, setStep] = useState<1 | 2>(1);
  const [selected, setSelected] = useState<
    { id: number; internalId: string; qty: number }[]
  >([]);
  const [showPinModal, setShowPinModal] = useState(false);
  const [showTerminalModal, setShowTerminalModal] = useState(false);
  const [pendingRefund, setPendingRefund] = useState<{
    employeeId?: any;
    employeeName?: any;
  } | null>(null);

  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const storeTaxes = useAppSelector((state) => state.store.taxes);
  const [isItemsTab, setIsItemTab] = useState(true);
  const [price, setPrice] = useState('');
  const [refundReason, setReason] = useState('');
  const { store, employee, terminal } = useAppSelector((state) => state.store);
  const usePaymentGateway = useAppSelector(
    (state) => state.store.internalSetting.usePaymentGateway,
  );
  const gwActiveTerminalId = useAppSelector(
    (state) => state.paymentGateway.activeTerminalId,
  );
  const gwTerminals = useAppSelector((state) => state.paymentGateway.terminals);
  const storeId = useAppSelector((state) => state.store.store.id);
  const [fetchTerminalConfigs] = useLazyGetTerminalConfigsQuery();
  const [disable, setDisable] = useState(false);
  const paymentMethods = useAppSelector((state) => state.store.paymentMethods);
  const [selectedRefundMethod, setSelectedRefundMethod] = useState<PAYMENT_METHOD | null>(null);

  useEffect(() => {
    if (!paymentMethods.length) return;
    const originalType = order.accumulatedPayment?.paymentMethodType ?? PAYMENT_METHOD_TYPE.CASH;
    const defaultMethod =
      paymentMethods.find((m) => m.type === originalType) ?? paymentMethods[0];
    setSelectedRefundMethod(defaultMethod);
  }, [order, paymentMethods]);

  useEffect(() => {
    if (!usePaymentGateway || !storeId) return;
    fetchTerminalConfigs({ storeId })
      .unwrap()
      .then((terminals) => dispatch(setTerminals(terminals)))
      .catch(() => {});
  }, [usePaymentGateway, storeId]);

  const isProdActive = ({
    prodId,
    internalId,
  }: {
    prodId: number;
    internalId: string;
  }) =>
    selected.find((sel) => sel.id === prodId && sel.internalId === internalId)
      ?.qty;
  const [formattedProducts, setFormattedProducts] = useState<any>([]);
  const [formattedDealsData] = useLazyDealsDataQuery();

  useEffect(() => {
    const getDeals = async () => {
      const productsData = await formatProducts(
        order?.orderProducts,
        formattedDealsData,
      );
      setFormattedProducts(productsData);
    };
    getDeals();
  }, [order]);
  const onSelect = ({
    id,
    internalId,
    qty,
  }: {
    id: number;
    internalId: string;
    qty: number;
  }) => {
    const exists = selected.find(
      (sel) => sel.id === id && sel.internalId === internalId,
    );
    if (!exists) {
      setSelected([...selected, { id, internalId, qty }]);
    } else {
      setSelected(
        selected.filter(
          (sel) => sel.id !== id || sel.internalId !== internalId,
        ),
      );
    }
  };

  const onChangeVal = ({
    id,
    internalId,
    qty,
    type,
  }: {
    id: number;
    internalId: string;
    qty: number;
    type: string;
  }) => {
    const value = selected.filter(
      (sel) => sel.id !== id || sel.internalId !== internalId,
    );
    if (type === 'add') {
      setSelected([...value, { id, internalId, qty: qty + 1 }]);
    } else {
      setSelected([...value, { id, internalId, qty: qty - 1 }]);
    }
  };
  const { adminAuthentication } = useAppSelector(
    (state) => state.store.internalSetting,
  );
  const [verifyRefundRole] = useLazyVerifyRefundRolesQuery({});
  const handleChange = (e: { target: { value: string } }) => {
    const formattedAmount = e.target.value.replace(/[^0-9.]/g, '');
    setPrice(formattedAmount);
  };
  const [postNewOrder] = usePostNewOrderMutation();
  const [fetchOrderById] = useLazyOrderByIdQuery();
  const {activeTerminalId,terminals} = useAppSelector(state =>state.paymentGateway)

  const onRefundOrder = ({
    employeeId,
    employeeName,
    terminalConfig,
  }: {
    employeeId?: any;
    employeeName?: any;
    terminalConfig?: TerminalConfig;
  }) => {
    const products = formattedProducts
      .flatMap((prod: any) => {
        const matchingSelection = selected.find(
          (sel) =>
            (sel.id === prod.productId && sel.internalId === prod.internalId) ||
            (sel.id === prod.dealId && sel.internalId === prod.dealInternalId),
        );

        if (matchingSelection) {
          return {
            ...prod,
            quantity: matchingSelection.qty,
            origQuantity: prod.quantity,
          };
        }
        return [];
      })
      ?.filter((prod: any) => prod);

    const total = isItemsTab
      ? products.reduce(
          (acc: number, prod: any) =>
            acc +
            prod.quantity *
              (prod.discountedPrice +
                (priceExclusiveTax ? prod.tax / prod.origQuantity : 0)),
          0,
        )
      : parseFloat(price);

    const totalTax = isItemsTab
      ? products.reduce(
          (acc: number, prod: any) =>
            acc + prod.quantity * (prod.tax / prod.origQuantity),
          0,
        )
      : 0;
    const totalDisc = isItemsTab
      ? products.reduce(
          (acc: number, prod: any) =>
            acc + prod.quantity * (prod.discount / prod.origQuantity),
          0,
        )
      : 0;
    const deliveryTax =
      order.type === 2
        ? parseFloat(((3.99 / 100) * storeTaxes[0].percentageRate).toFixed(2))
        : 0;
    const payment = {
      paymentMethodId: selectedRefundMethod?.id ?? order.accumulatedPayment?.paymentMethodId ?? 1,
      paymentMethodName: selectedRefundMethod?.name ?? order.accumulatedPayment?.paymentMethod?.name ?? 'Cash',
      paymentMethodType: selectedRefundMethod?.type ?? order.accumulatedPayment?.paymentMethodType ?? 1,
      totalAmount:
        deliveryTax + totalTax === order.accumulatedPayment?.tax
          ? total + deliveryTax
          : total,
      deliveryCharges: 0,
      subTotal: total - (priceExclusiveTax ? totalTax : 0) + totalDisc,
      tax:
        deliveryTax + totalTax === order.accumulatedPayment?.tax
          ? totalTax + deliveryTax
          : totalTax,
      discount: totalDisc,
      changedAmount: 0,
      paidAmount: total,
      isRefunded: 1,
      customDeliveryCharges:
        deliveryTax + totalTax === order.accumulatedPayment?.tax
          ? order.accumulatedPayment?.customDeliveryCharges
          : 0,
    };

    const payload = {
      postNewOrder,
      notes: '',
      userInfo: {
        userId: employeeId || employee.id,
        userName: employeeName || employee.name,
        terminalId: terminal.id,
        terminalName: terminal.name,
      },

      charges: { chargesRate: 0, chargesValue: 0, totalCharges: 0 },
      pickupTime: '',
      cartItems: isItemsTab ? ProductMappingToCartItems(products) : {},
      store,
      payment,

      orderType: order.type,
      tenantId: order.tenantId,
      // Type 1 for CASH
      customerPhone: '',
      customer: order.customer as Customer,
      status: ORDER_TPYE_INTERNAL.refundedOrder,
      source: ORDER_SOURCE.POS,
      isPaid: 1,
      preprationStatus: ORDER_PREPARATION_STATUS.COMPLETED,
      salesOrderId: order.externalId,
      reason: refundReason,
      isRefunded: true,
      isOrderRefunded: !!(
        isItemsTab && products.length === formattedProducts.length
      ),
      code: order.code,
      refundedOrderId: order.POSOrderId,
      ...(usePaymentGateway &&
        selectedRefundMethod?.type === PAYMENT_METHOD_TYPE.DIGITAL &&
        order.accumulatedPayment?.paymentMethod.name === "Card" &&
        activeTerminalId && {
          terminalConfig: terminals?.filter((val) => val.terminalId === activeTerminalId)[0] || [],
          gatewayPaymentAmount: Math.round(total * 100) / 100,
          isGatewayRefund: true,
        }),
    };
    setDisable(true);
    createOrder(payload)
      .then(async (newOrder) => {
        await window.app.updateOrderRefundStatus({
          orderId: order?.POSOrderId,
          productIds: [],
        });
        setDisable(false);
        await getTaxInvoice({
          orderId: newOrder.id,
          refunded: order.externalId,
          fetchOrderById,
        });
        refetchOrder();
        // onCloseModal();
        return true;
      })
      .catch(() => {
                setDisable(false);
        return false;
      });
  };

  const resolveTerminalAndRefund = (employeeInfo: {
    employeeId?: any;
    employeeName?: any;
  }) => {
    const isGatewayRefundNeeded =
      usePaymentGateway &&
      selectedRefundMethod?.type === PAYMENT_METHOD_TYPE.DIGITAL &&
      order.accumulatedPayment?.paymentMethodType === PAYMENT_METHOD_TYPE.DIGITAL;

    if (!isGatewayRefundNeeded) {
      onRefundOrder(employeeInfo);
      return;
    }

    if (gwTerminals.length === 0) {
      showAlert('No active payment terminals found. Please check settings.');
      return;
    }

    const terminalId =
      gwActiveTerminalId ??
      (gwTerminals.length === 1 ? gwTerminals[0].id : null);

    if (terminalId === null) {
      setPendingRefund(employeeInfo);
      setShowTerminalModal(true);
      return;
    }

    dispatch(setActiveTerminal(terminalId));
    const terminalConfig = gwTerminals.find(
      (t) =>
        Number(t.id) === Number(terminalId) ||
        Number(t.terminalId) === Number(terminalId),
    );
    onRefundOrder({ ...employeeInfo, terminalConfig });
  };

  const onIssueRefund = async () => {
    if (step === 1) {
      setStep(2);
    } else {
      if (!disable) {
        if (adminAuthentication) {
          setShowPinModal(true);
        } else {
          resolveTerminalAndRefund({});
        }
      }
    }
  };
  const onPinReady = async (pin: string) => {
    const response = await verifyRefundRole({ pin });
    if (response?.data?.id) {
      setShowPinModal(false);
      resolveTerminalAndRefund({
        employeeId: response.data.id,
        employeeName: response.data.name,
      });
    } else {
      showAlert(response?.data?.message || 'Could Not Access Info');
    }
  };
  const disableCheck = () => {
    if (step === 1) {
      if (isItemsTab) {
        return selected.length === 0;
      }
      const parsedPrice = parseFloat(price);
      return (
        price === '' || parsedPrice > order.accumulatedPayment?.totalAmount
      );
    }
    return refundReason === '';
  };

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-fade">
      <div className="absolute bg-stone-100 rounded-lg h-[600px] w-[800px]">
        <div className="flex flex-col static h-full p-4">
          <div className="flex w-full h-[8%] justify-between">
            {step === 2 ? (
              <div
                className="cursor-pointer hover:shadow-sm w-[35px] h-[35px] p-1 border border-gray-200 rounded flex "
                onClick={() => setStep(1)}
                aria-hidden
              >
                <img src={arrowBack} alt="close-btn" />
              </div>
            ) : (
              <div className="w-[35px] h-[35px] " />
            )}

            <p className="font-medium uppercase">{STRINGS.issueRefund}</p>
            <div
              className="cursor-pointer hover:shadow-sm w-[30px]"
              onClick={onCloseModal}
              aria-hidden
            >
              <img src={btnClose} alt="close-btn" />
            </div>
          </div>
          {step === 1 ? (
            <div className="py-2 flex flex-col text-center h-[82%]">
              <div className="">
                <button
                  type="button"
                  onClick={() => {
                    setIsItemTab(true);
                  }}
                  className={`w-[200px] ${isItemsTab ? 'bg-primary hover:bg-primary-400 text-white' : ' bg-white text-primary'} font-semibold py-2 px-4 border border-primary  rounded-l`}
                >
                  {STRINGS.item}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsItemTab(false);
                  }}
                  className={`w-[200px] ${!isItemsTab ? 'bg-primary hover:bg-primary text-white' : 'bg-white text-primary'} font-semibold py-2 px-4 border border-primary rounded-r`}
                >
                  {STRINGS.amount}
                </button>
              </div>
              <div className="h-[90%]">
                {isItemsTab ? (
                  <>
                    <div className="h-[92%] overflow-auto p-4 flex flex-col gap-2">
                      {formattedProducts?.map((orderProd: any) => {
                        return (
                          <ProductItem
                            product={orderProd}
                            selected={
                              isProdActive({
                                prodId: orderProd.dealId
                                  ? orderProd.dealId
                                  : orderProd.productId,
                                internalId: orderProd.dealInternalId
                                  ? orderProd.dealInternalId
                                  : orderProd.internalId
                                    ? orderProd.internalId
                                    : '',
                              })
                                ? true
                                : false
                            }
                            selectedQuantity={
                              isProdActive({
                                prodId: orderProd.dealId
                                  ? orderProd.dealId
                                  : orderProd.productId,
                                internalId: orderProd.dealInternalId
                                  ? orderProd.dealInternalId
                                  : orderProd.internalId
                                    ? orderProd.internalId
                                    : '',
                              }) || 1
                            }
                            onSelect={onSelect}
                            onChangeVal={onChangeVal}
                          />
                        );
                      })}
                    </div>
                    <div className="h-[8%]">
                      <span className="text-xs text-gray-600">
                        {STRINGS.itemNotes}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="h-[92%] p-4">
                      <div className="p-2">
                        <span className="font-semibold text-sm">
                          {STRINGS.amountToRefund}
                        </span>
                      </div>
                      <input
                        className="border border-2 border-gray-300 p-3 rounded w-[80%]  placeholder-gray-dark focus:outline-none focus-visible:outline-none"
                        onChange={handleChange}
                        placeholder="Enter Amount"
                        value={price}
                      />
                    </div>
                    <div className="h-[8%]">
                      <span className="text-xs text-gray-600">
                        {`${STRINGS.totalAmountNotes} ${DecoratedPrice(order.accumulatedPayment?.totalAmount)}`}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          ) : (
            <RefundWithReason
              productsList={formattedProducts}
              isProductLevel={!!isItemsTab}
              price={parseFloat(price)}
              selected={selected}
              setReason={setReason}
              refundReason={refundReason}
            />
          )}

          {order.accumulatedPayment?.paymentMethod.name === "Card" &&
            paymentMethods.length > 0 && (
            <div className="flex flex-col items-center gap-1 pb-2">
              <span className="text-xs text-gray-600 font-semibold">Refund via</span>
              <div className="flex">
                {paymentMethods.map((method) => (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setSelectedRefundMethod(method)}
                    className={`px-6 py-1 border font-semibold text-sm first:rounded-l last:rounded-r ${
                      selectedRefundMethod?.id === method.id
                        ? 'bg-primary text-white border-primary'
                        : 'bg-white text-primary border-primary'
                    }`}
                  >
                    {method.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-4 justify-center">
            <Button
              onClick={onCloseModal}
              label={STRINGS.cancel}
              customClass="w-[200px]"
              type="secondary"
            />
            <Button
              onClick={onIssueRefund}
              label={STRINGS.refund}
              customClass="w-[200px]"
              disabled={disableCheck()}
            />
          </div>
        </div>
      </div>
      {showPinModal && (
        <PinInputModal
          onCloseModal={() => {
            setShowPinModal(false);
          }}
          onPinReady={onPinReady}
        />
      )}
      {showTerminalModal && (
        <TerminalSelectionModal
          terminals={gwTerminals}
          onClose={() => {
            setShowTerminalModal(false);
            setPendingRefund(null);
          }}
          onConfirm={(terminalId) => {
            setShowTerminalModal(false);
            dispatch(setActiveTerminal(terminalId));
            const terminalConfig = gwTerminals.find(
              (t) =>
                Number(t.id) === Number(terminalId) ||
                Number(t.terminalId) === Number(terminalId),
            );
            const employeeInfo = pendingRefund || {};
            setPendingRefund(null);
            onRefundOrder({ ...employeeInfo, terminalConfig });
          }}
        />
      )}
    </div>
  );
}

export default IssueRefundModal;
