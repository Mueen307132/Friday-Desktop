import { useLocation, useNavigate } from 'react-router-dom';
import Button from 'renderer/components/Button';
import Loader from 'renderer/components/Loader';
import Row from 'renderer/components/common/Row';
import TextElement from 'renderer/components/common/TextElement';
import { useFetchProductsWithVariantsMutation } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { addToCart } from 'renderer/screens/cart/cart.slice';
import {
  setAddressesOptions,
  setCustomer,
} from 'renderer/screens/customer/customer.slice';
import { showAlert } from 'renderer/utils/alert';
import { DecoratedPrice } from 'utils/helper';
import { STRINGS } from 'utils/language/en';
import { ORDER_TYPE } from 'utils/types';
import moment from 'moment';

interface ICustomerTableProps {
  data: any[];
  isLoading: boolean;

  pageIndex: number;
  totalPages: number;
  totalCount: number;
  hasPagination: boolean;
  getPageNumbers: () => (number | 'ellipsis')[];
  onPageChange: (page: number) => void;
}

const CustomersHistoryTable: React.FC<ICustomerTableProps> = ({
  data,
  isLoading,
  pageIndex,
  totalPages,
  hasPagination,
  getPageNumbers,
  onPageChange,
}) => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { state } = useLocation();

  const cartCustomer = useAppSelector((state) => state.customer.customer);

  const {
    taxes: storeTaxes,
    store: { config },
  } = useAppSelector((state) => state.store);

  const priceExclusiveTax = config?.priceExclusiveTax;

  const [fetchProductsWithVariants, { isLoading: isLoadingProducts }] =
    useFetchProductsWithVariantsMutation();

  const getType = (type) => {
    return type === ORDER_TYPE.Collection
      ? STRINGS.takeaway
      : type === ORDER_TYPE.Delivery
        ? STRINGS.delivery
        : type === ORDER_TYPE.Dining
          ? STRINGS.dineIn
          : type === ORDER_TYPE.Pickup
            ? STRINGS.pickup
            : type?.toString() || '-';
  };

  const handleCopyOrder = async (row: any) => {
    try {
      if (!row?.orderProducts || !Array.isArray(row.orderProducts)) {
        showAlert('No products found in this order');
        return;
      }
      // dispatch(resetCart());
      // Extract products array with productId and variantId
      const products = row.orderProducts.map((orderProduct: any) => ({
        productId: orderProduct.productId,
        variantId: orderProduct.productVariantId || undefined,
      }));

      // Call the API
      const result = await fetchProductsWithVariants(products).unwrap();

      // Check if any products were found in the API response
      if (!result || !Array.isArray(result) || result.length === 0) {
        showAlert('Products not assigned to the store');
        return;
      }

      // Check if all products are null (not found in database)
      const hasAnyValidProduct = result.some(
        (apiData: any) =>
          apiData.product !== null && apiData.product !== undefined,
      );

      if (!hasAnyValidProduct) {
        showAlert('Products not assigned to the store');
        return;
      }

      // Map through orderProducts (one product can appear multiple times with different modifiers)
      if (row.orderProducts && Array.isArray(row.orderProducts)) {
        row.orderProducts.forEach((orderProduct: any) => {
          // Find matching product+variant in API response.
          // Normalize 0, undefined, and null all to null so that
          // "no variant" always matches regardless of the source.
          const normalizeVariantId = (id: any) => id || null;
          const apiProductData = result.find(
            (apiData: any) =>
              apiData.productId === orderProduct.productId &&
              normalizeVariantId(apiData.variantId) ===
                normalizeVariantId(orderProduct.productVariantId),
          );

          // Check if product exists in DB (product is not null in API response)
          if (!apiProductData || !apiProductData.product) {
            console.warn(
              `Product ${orderProduct.productId} not found in database`,
            );
            return;
          }

          const product = apiProductData.product;
          const variants = apiProductData.variants || [];

          // Determine which variant to use
          let selectedVariant = null;
          if (orderProduct.productVariantId) {
            selectedVariant = variants.find(
              (v: any) => v.id === orderProduct.productVariantId,
            );
          } else if (variants.length > 0) {
            // If no variantId specified but variants exist, use first variant
            selectedVariant = variants[0];
          }

          // Get category and itemGroup from orderProduct
          const category = orderProduct.category || {
            id: orderProduct.categoryId || 0,
            name: orderProduct.categoryName || '',
          };
          const itemGroup = {
            id: orderProduct.itemGroupId ?? null,
            name: orderProduct.itemGroupName || '',
          };

          // Convert modifiers array to object format
          const modifiersObject: { [key: string]: any } = {};
          if (
            orderProduct.orderProductModifiers &&
            Array.isArray(orderProduct.orderProductModifiers)
          ) {
            orderProduct.orderProductModifiers.forEach((modifier: any) => {
              // Convert orderProductModifierValues to modifersValues format
              const modifersValues = (
                modifier.orderProductModifierValues || []
              ).map((value: any) => {
                let mod: any = {
                  id: value.modifierValueId,
                  name: value.modifierValueName,
                  salePrice: value.price || 0,
                  parentId: value.parentId || 0,
                };
                if (value.parentId) {
                  mod.modifierValueId = value.modifierValueId;
                }
                return mod;
              });

              // Create modifier object with key as modifierId
              modifiersObject[`${modifier.modifierId}`] = {
                id: modifier.modifierId,
                name: modifier.modifierName,
                modifierId: modifier.modifierId,
                modifersValues,
                compulsory: false, // Default value, adjust if needed
                allowedSelection: 0, // Default value, adjust if needed
              };
            });
          }

          const variant = selectedVariant
            ? {
                id: selectedVariant.id,
                name:
                  product.name.toLowerCase().includes('slice') &&
                  product.name.toLowerCase().includes('pop') &&
                  orderProduct.productVariantName
                    ? orderProduct.productVariantName
                    : selectedVariant.name,
                salePrice:
                  product.name.toLowerCase().includes('slice') &&
                  product.name.toLowerCase().includes('pop')
                    ? product.price
                    : selectedVariant.salePrice,
                productDiscount: selectedVariant.productDiscount || null,
                hasModifiers: selectedVariant.hasModifiers || false,
                selection: selectedVariant.variantValues
                  ? selectedVariant.variantValues.reduce(
                      (acc: any, vv: any) => {
                        acc[vv.variantValueId] = {
                          id: vv.id,
                          name: vv.name,
                          originalValueId: vv.originalValueId,
                          variantValueId: vv.variantValueId,
                        };
                        return acc;
                      },
                      {},
                    )
                  : {},
              }
            : null;
          const uniqueIDs = Object.values(modifiersObject).map((modifier) => {
            const uniqueValues = modifier.modifersValues?.map((test: any) => {
              return test.id;
            });
            return `${uniqueValues?.join('')}`;
          });
          const updatedModifiers = Object.keys(modifiersObject)
            .filter(
              (key: string) => modifiersObject[key]?.modifersValues?.length > 0,
            )
            .map((key: string) => ({
              ...modifiersObject[key],
              modifersValues: modifiersObject[key].modifersValues,
            }));
          // Prepare cart item structure
          const cartItem = {
            internalId: product.hasVariants
              ? `custom${uniqueIDs}_${variant?.id}`
              : `custom${uniqueIDs}_${product?.id}`,
            id: product.id,
            name: product.name,
            salePrice:
              variant?.salePrice ||
              product.salePrice ||
              orderProduct.discountedPrice ||
              orderProduct.price,
            taxId: product.taxId || orderProduct.taxId || 0,
            hasModifiers: updatedModifiers?.length > 0 || false,
            hasVariants: product.hasVariants || false,
            productDiscount: selectedVariant?.productDiscount || null,
            variant,
            modifiers: updatedModifiers.length > 0 ? updatedModifiers : {},
            itemGroup,
            category,
            notes: orderProduct.notes || '',
            quantity: 1,
          };

          // Add to cart quantity number of times
          const quantity = orderProduct.quantity || 1;
          for (let i = 0; i < quantity; i += 1) {
            // TODO: Uncomment when ready to add to cart
            dispatch(
              addToCart({
                cartItem,
                storeTaxes,
                exclusiveTax: priceExclusiveTax,
              }),
            );
          }
        });
      }
      dispatch(setAddressesOptions(state?.customer?.customerAddresses || []));

      if (!state?.fromAddressModal) {
        const isSameCustomer =
          state?.customer?.recordId &&
          cartCustomer?.recordId &&
          String(state.customer.recordId) === String(cartCustomer.recordId);

        if (!isSameCustomer) {
          const customer = {
            firstName: state?.customer?.firstName,
            lastName: state?.customer?.lastName,
            phoneNumber: state?.customer?.phoneNumber,
            address:
              row.orderDelivery?.address ||
              state?.customer?.customerAddresses[0]?.address ||
              '' + ' ' + state?.customer?.customerAddresses[0]?.city?.name ||
              '  ',
            email: state?.customer?.email,
            recordId: state?.customer?.recordId,
            customerId: state?.customer?.id,
          };
          dispatch(setCustomer(customer));
        }
      }

      navigate('/protected/menu');
    } catch (error: any) {
      console.error('Error fetching products with variants:', error);
      showAlert(
        error?.data?.message || 'Failed to fetch products with variants',
      );
    }
  };

  if (isLoading) return <Loader />;

  if (data.length === 0)
    return (
      <div className="text-center py-8">
        <span className="text-gray-dark">NO DATA!</span>
      </div>
    );

  const getBgColor = (orderType: number) => {
    return orderType === ORDER_TYPE.Delivery
      ? 'bg-orange-600'
      : orderType === ORDER_TYPE.Collection
        ? 'bg-blue-600'
        : orderType === ORDER_TYPE.Dining
          ? 'bg-green-600'
          : 'bg-gray-600';
  };

  return (
    <div className="my-6 space-y-3 w-full">
      <div className="grid grid-cols-4 gap-3 w-full px-4">
        {data?.map((item) => (
          <Row
            key={item.id}
            className="w-full flex flex-col bg-white rounded-lg overflow-hidden h-[600px]"
          >
            {/* Header */}
            <Row
              className={`w-full ${getBgColor(item.type)} text-white justify-between p-2 shrink-0`}
            >
              <TextElement as="h3" className="p-0 !text-white">
                Order # {item.id}
              </TextElement>

              <div>
                <TextElement className="p-0 !text-white">
                  {getType(item.type)}
                </TextElement>

                <TextElement className="p-0 !text-white">
                  {item.date === null
                    ? 'N/A'
                    : moment(item.date).format('DD-MM-YYYY')}
                </TextElement>
              </div>
            </Row>

            {/* Body */}
            <div className="w-full flex flex-col flex-1 overflow-hidden">
              {/* Products */}
              <div className="flex-1 overflow-y-auto p-2 space-y-3">
                {item.orderProducts.map((product) => (
                  <Row
                    key={`${product.productId}-${product.productName}`}
                    className="flex-col gap-2 items-start w-full bg-slate-100 p-3 rounded-lg"
                  >
                    <Row className="w-full justify-between">
                      <TextElement as="h4">{product.productName}</TextElement>

                      <TextElement as="h4">
                        {DecoratedPrice(product.price || 0)}
                      </TextElement>
                    </Row>

                    <div className="flex flex-col gap-2 w-full">
                      {product?.orderProductModifiers?.map((modifier) => (
                        <div key={modifier.id}>
                          <Row className="w-full flex-col items-start gap-2">
                            {modifier?.orderProductModifierValues?.length > 0 &&
                              modifier.orderProductModifierValues.map(
                                (value) => (
                                  <Row
                                    key={value.id}
                                    className="w-full justify-between border-b border-slate-300"
                                  >
                                    <TextElement as="p" className="w-full">
                                      {value.modifierValueName}
                                    </TextElement>

                                    <TextElement
                                      as="p"
                                      className="w-full text-end"
                                    >
                                      {value.price
                                        ? DecoratedPrice(value.price)
                                        : '-'}
                                    </TextElement>
                                  </Row>
                                ),
                              )}
                          </Row>
                        </div>
                      ))}
                    </div>
                  </Row>
                ))}
              </div>

              {/* Footer */}
              <div className="border-t bg-white p-3 shrink-0">
                <div className="space-y-1">
                  <Row className="justify-between">
                    <TextElement>{STRINGS.subTotal}</TextElement>
                    <TextElement>{DecoratedPrice(item.netAmount)}</TextElement>
                  </Row>

                  <Row className="justify-between">
                    <TextElement>{STRINGS.Tax}</TextElement>
                    <TextElement>{DecoratedPrice(item.totalTax)}</TextElement>
                  </Row>

                  <Row className="justify-between">
                    <TextElement>{STRINGS.deliveryCharges}</TextElement>

                    <TextElement>
                      {item.type === ORDER_TYPE.Delivery
                        ? DecoratedPrice(3.99)
                        : DecoratedPrice(0)}
                    </TextElement>
                  </Row>

                  <Row className="justify-between">
                    <TextElement as="h4">{STRINGS.total}</TextElement>

                    <TextElement as="h4">
                      {item.type === ORDER_TYPE.Delivery
                        ? DecoratedPrice(item.grossAmount + 3.99)
                        : DecoratedPrice(item.grossAmount)}
                    </TextElement>
                  </Row>
                </div>

                <Button
                  label={STRINGS.copyOrder}
                  customClass="bg-primary font-bold text-sm w-full !py-4 mt-3"
                  onClick={() => handleCopyOrder(item)}
                  disabled={isLoadingProducts}
                />
              </div>
            </div>
          </Row>
        ))}
      </div>

      {hasPagination && (
        <div className="flex items-center justify-center gap-2 py-3 border-t bg-white shrink-0">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, pageIndex - 1))}
            disabled={pageIndex <= 1}
            className="px-3 py-1.5 rounded border border-gray-300 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            Previous
          </button>

          <div className="flex items-center gap-1">
            {getPageNumbers().map((page, i) =>
              page === 'ellipsis' ? (
                <span key={`ellipsis-${i}`} className="px-2 text-gray-500">
                  …
                </span>
              ) : (
                <button
                  key={page}
                  type="button"
                  onClick={() => onPageChange(page)}
                  className={`min-w-[32px] px-2 py-1.5 rounded text-sm font-medium ${
                    pageIndex === page
                      ? 'bg-primary text-white'
                      : 'border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {page}
                </button>
              ),
            )}
          </div>

          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages, pageIndex + 1))}
            disabled={pageIndex >= totalPages}
            className="px-3 py-1.5 rounded border border-gray-300 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default CustomersHistoryTable;
