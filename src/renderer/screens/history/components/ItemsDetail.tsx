import { DecoratedPrice } from 'utils/helper';
import { STRINGS } from 'utils/language/en';
import { ORDER } from 'utils/types';
import { useEffect, useState } from 'react';
import { useLazyDealsDataQuery } from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import { ModifierList } from 'renderer/screens/cart/component/CartBody';
import TextElement from 'renderer/components/common/TextElement';
import { formatProducts } from '../history.helper';

function calcModsUnitPrice(mods: any[]): number {
  return (mods ?? []).reduce((acc: number, mod: any) => {
    const vals = mod.orderProductModifierValues ?? mod.modifersValues ?? [];
    return (
      acc +
      vals.reduce(
        (s: number, v: any) => s + Number(v.price ?? v.salePrice ?? 0),
        0,
      )
    );
  }, 0);
}

function ItemsDetail({
  order,
  refundOrder,
  className,
}: {
  order: ORDER;
  refundOrder: ORDER;
  className?: string;
}) {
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

  return (
    <div className={` ${className}`}>
      <TextElement as="h3" className="w-full">
        {STRINGS.items}
      </TextElement>
      <div className="flex flex-col divide-y divide-gray-200 gap-3 bg-slate-100 rounded p-2">
        {formattedProducts?.map((product: any) => {
          let refundProduct: { quantity: number } | null;
          refundProduct =
            (!product.dealId &&
              refundOrder?.orderProducts?.find(
                (prod: any) => prod.refundedProdId === product.posProdId,
              )) ||
            null;
          if (refundOrder?.orderProducts?.length) {
            refundOrder?.orderProducts?.find((prod: any) => {
              const dealProd = product.products?.find(
                (refundProd: any) =>
                  refundProd.posProdId === prod.refundedProdId,
              );
              if (dealProd) {
                refundProduct = {
                  ...dealProd,
                  quantity: prod.quantity / dealProd.dealQuantity,
                };
              }
            }) || null;
          }
          return (
            <div>
              {product.dealId ? (
                <div>
                  <div className="grid grid-cols-2  font-bold text-md">
                    <span>
                      {product.name}{' '}
                      {product.productVariantName
                        ? `- ${product.productVariantName}`
                        : ''}
                      {product.quantity !== 1 && (
                        <span className="font-normal text-sm ">
                          {' '}
                          x{product.quantity - (refundProduct?.quantity || 0)}
                        </span>
                      )}{' '}
                      <span className="font-normal text-sm text-red">
                        {refundProduct &&
                          ` (Returned ${refundProduct.quantity})`}
                      </span>
                    </span>

                    <span className="text-end font-bold">
                      {product?.price ? DecoratedPrice(product?.price) : 0}
                    </span>
                  </div>

                  {product?.products?.map((prodData: any) => {
                    return (
                      <div className="grid grid-cols-2 px-4">
                        <span className="font-medium">
                          {prodData.productName}{' '}
                          {product.productVariantName
                            ? `- ${product.productVariantName}`
                            : ''}
                          {prodData.quantity !== 1 && (
                            <span className="font-normal text-sm ">
                              {' '}
                              x{prodData.dealQuantity}
                            </span>
                          )}
                        </span>
                        <ModifierList
                          modifiers={prodData.orderProductModifiers}
                        />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-2">
                  <TextElement as="h4" className="w-full">
                    {product.productName}{' '}
                    {product.productVariantName
                      ? `- ${product.productVariantName}`
                      : ''}
                    {product.customQty && (
                      <span className="font-normal text-sm ">
                        {' '}
                        ({product.customQty} {product.unitOfMeasure} )
                      </span>
                    )}
                    {product.quantity !== 1 && (
                      <span className="font-normal text-sm ">
                        {' '}
                        x{product.quantity}
                      </span>
                    )}
                    <span className="font-normal text-sm text-red">
                      {refundProduct && ` (Returned ${refundProduct.quantity})`}
                    </span>
                  </TextElement>

                  <TextElement as="h4" className="text-end">
                    {product.price
                      ? DecoratedPrice(
                          (product.price -
                            calcModsUnitPrice(product.orderProductModifiers)) *
                            (product.quantity ?? 1),
                        )
                      : 0}
                  </TextElement>

                  {!product?.productName?.toLowerCase().includes('slice') && (
                    <div className="col-span-2">
                      <ModifierList
                        modifiers={product?.orderProductModifiers}
                        totalCount={product.quantity ?? 1}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
export default ItemsDetail;
