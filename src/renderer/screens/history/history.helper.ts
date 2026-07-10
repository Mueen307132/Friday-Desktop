import { OrderProduct } from 'utils/types';
import mapModifiersToDB, {
  fetchDealsData,
  getDealCountFromOrderLine,
  resolveTotalRequiredProductsForOrderLine,
} from '../parkOrders/unpark.helper';
interface origQuantity extends OrderProduct {
  origQuantity: number;
}
const ProductMappingToCartItems = (products: origQuantity[]) => {
  let mappedPorducts = {};

  products.map((prod) => {
    if (prod.dealId) {
      prod.products.map((product: any) => {
        const mapProduct = {
          category: product.category,
          discounts: [],
          hasModifiers: false,
          hasVariants: false,
          internalId: `dealcustom${Math.floor(Math.random() * 20000 + 1)}/${prod.productId}`,
          id: product.productId,
          itemGroup: {
            id: product.itemGroupId,
            name: product.itemGroupName,
          },
          name: product.productName,
          price: product.price,
          productDiscount: null,
          salePrice: 0,
          customQty: product.customQty,
          tax: product.tax / prod.origQuantity,
          taxId: 0,
          modifiers: {},
          dealId: prod.dealId,
          dealPrice: product.salePrice,
          refundedProdId: product.posProdId,
          taxes: [],
          isRefunded: 1,
          totalCount: product.dealQuantity * prod.quantity,
          quantity: product.dealQuantity,
          variant: {
            id: product.productVariantId,
            name: product.productVariantName,
            productDisocunt: null,
            taxId: 0,
            selection: {},
          },
        };
        mappedPorducts = {
          ...mappedPorducts,
          [mapProduct.internalId]: mapProduct,
        };
        return true;
      });
    } else {
      const mapProduct = {
        category: prod.category,
        discounts: [],
        productDeliveryDiscount:
          prod.quantity * (prod.discount / prod.origQuantity) || 0,
        hasModifiers: false,
        hasVariants: false,
        internalId:
          prod.internalId ||
          `custom${Math.floor(Math.random() * 20000 + 1)}/${prod.productId}`,
        id: prod.productId,
        itemGroup: {
          id: prod.itemGroupId,
          name: prod.itemGroupName,
        },
        name: prod.productName,
        price: prod.price,
        productDiscount: null,
        refundedProdId: prod.posProdId,
        salePrice: 0,
        tax: prod.tax / prod.origQuantity,
        taxId: 0,
        customQty: prod.customQty,
        modifiers: {},
        isRefunded: 1,
        taxes: [],
        totalCount: prod.quantity,
        variant: {
          id: prod.productVariantId,
          name: prod.productVariantName,
          productDisocunt: null,
          taxId: 0,
          selection: {},
        },
      };

      mappedPorducts = {
        ...mappedPorducts,
        [mapProduct.internalId]: mapProduct,
      };
    }
    return true;
  });

  return mappedPorducts;
};
export const formatProducts = async (products: any, dealsCallback?: any) => {
  const formattedData: any = [];

  try {
    await Promise.all(
      products?.map(async (thisProduct: any) => {
        try {
          const product = thisProduct || {};
          if (product?.dealId) {
            const dealResponse = await dealsCallback({
              dealId: product.dealId,
              productId: product.productId,
              variantId: product?.productVariantId || null,
            });

            const dealData = dealResponse?.data?.length
              ? dealResponse?.data[0]
              : {};
            const totalReq = await resolveTotalRequiredProductsForOrderLine(
              product.dealId,
              product.totalRequiredProducts,
            );
            const dealQty = getDealCountFromOrderLine(
              products,
              product.dealInternalId,
              totalReq,
            );
            const index = formattedData?.findIndex(
              (obj: { dealId: number; dealInternalId: string }) =>
                obj?.dealId === product?.dealId &&
                obj?.dealInternalId === product?.dealInternalId,
            );
            const dealSalePrice =
              products
                ?.filter(
                  (p: any) =>
                    p.dealId === thisProduct.dealId &&
                    p.dealInternalId === thisProduct.dealInternalId,
                )
                .reduce(
                  (acc: number, curr: any) =>
                    acc +
                    Number(curr.discountedPrice || curr.price || 0) *
                      curr.quantity,
                  0,
                ) / dealQty || 0;
            if (index === -1) {
              formattedData.push({
                id: dealData?.id,
                name: dealData?.name,
                salePrice:
                  dealData?.dealSalePriceTotal ??
                  dealData?.dealProductSalePrice,
                dealId: dealData?.id,
                productName: dealData?.name,
                tax: product.tax,
                discountedPrice: dealSalePrice,
                discount: 0,
                price: dealSalePrice,
                quantity: dealQty,
                products: [
                  {
                    ...product,
                    dealQuantity: product.quantity / dealQty,
                    internalId: product.internalId,
                  },
                ],
                dealInternalId: product.dealInternalId,
              });
            } else {
              formattedData[index] = {
                ...formattedData[index],
                tax: formattedData[index].tax + product.tax,
                products: [
                  ...formattedData[index].products,
                  {
                    ...product,
                    dealQuantity: product.quantity / dealQty,
                    internalId: product.internalId,
                  },
                ],
              };
            }
          } else {
            formattedData?.push({
              ...product,
              internalId: product.internalId,
            });
          }
        } catch (error) {
          console.error(`Error processing product:`, thisProduct, error);
        }
      }),
    );
  } catch (error) {
    console.error('Error processing products:', error);
  }
  const filteredResults = formattedData?.filter(
    (items: any) => items?.id || items?.orderId,
  );

  return filteredResults;
};

export default ProductMappingToCartItems;
