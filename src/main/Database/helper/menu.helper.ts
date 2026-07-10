/* eslint-disable no-restricted-syntax */
/* eslint-disable no-unsafe-optional-chaining */

import {
  ITEM_GROUP,
  CATEGORY,
  PRODUCT,
  PRODUCT_DISCOUNT,
  ORDER_DISCOUNT,
  MODIFIER,
  MODIFIER_VALUES,
  VARIANT,
  VARIANT_VALUE,
  Menu,
  Deals_Type,
  Discount_Type,
  PRODUCT_SYNC,
  Product_Modifier_Details,
} from 'utils/types';
import moment from 'moment';
import {
  PRODUCT_ORDER_SOURCE,
  PRODUCT_ORDER_TYPE,
} from 'utils/types/ProductOrderSoruce';
import { POS_LIMIT_DISCOUNT } from 'utils/types/POSLimitDiscount';
import { DEALS, DEAL_PRODUCTS } from 'utils/types/Deals';
import {
  insertMenu,
  insertProductsWithVariants,
  insertModifiersOnly,
  insertVariantOptionsOnly,
  insertDiscounts,
  insertDeals,
} from '../Services/menu.service';
import executeFetchCommand from '../Services/servicesHelper';
import { getStorageData } from '../../../shared/serverHelpers';
import { SQLiteDatabase } from '../types';
import { sqLiteClient } from '..';
import InsertInTransaction from '../Generics';

const syncMenuMethod = async (data: any): Promise<any> => {
  const MenuItems = data?.items;
  const productsRaw = data?.products;
  const itemGroups: ITEM_GROUP[] = [];
  const categories: CATEGORY[] = [];

  for (const item of MenuItems) {
    if (!item) return;
    // For itemGroups
    itemGroups.push({
      id: item.id,
      name: item.name,
      description: item.description,
      position: item.position,
    });

    // For categories
    for (const category of item.categories || []) {
      // eslint-disable-next-line no-continue
      if (!category) continue;

      categories.push({
        id: category.id,
        name: category.name,
        description: category.description,
        itemGroupId: category.itemGroupId,
        position: category.position,
        imgURL: category.imageUrl || '',
      });

      // For Products
    }
  }

  const menu: Menu = {
    ItemGroups: itemGroups,
    Categories: categories,
  };

  const finalResult = await insertMenu(menu);
  // eslint-disable-next-line consistent-return
  return finalResult;
};

export const syncProductsMethod = async (
  data: any,
  options?: { clearFirst?: boolean },
): Promise<any> => {
  const productsRaw = data?.products;
  const clearFirst = options?.clearFirst !== false;
  const productsSet: PRODUCT[] = [];

  const modifiers: Product_Modifier_Details[] = [];
  const variants: VARIANT[] = [];
  const variantsValues: VARIANT_VALUE[] = [];
  const productOrderSoruce: PRODUCT_ORDER_SOURCE[] = [];
  const productOrderType: PRODUCT_ORDER_TYPE[] = [];
  for (const product of productsRaw || []) {
    productsSet.push({
      id: product.id,
      code: product.code,
      name: product.name,
      description: product.description,
      position: product.position,
      itemGroupId: product.itemGroupId,
      categoryId: product.categoryId,
      imgURL: product.imageUrl || '',
      isOpenPriceProduct: product.isOpenPriceProduct,
      unitOfMeasure: product.unitOfMeasure,
      salePrice: product.salePrice,
      preparationTime: product.preparationTime,
      hasModifiers: !!product.hasModifiers,
      hasVariants: !!(
        product.productVariants !== null && product.productVariants.length > 0
      ),
      taxId: !product?.tax || product?.tax === null ? 0 : product?.tax?.taxId,
      kitchenPrinterCategoryId: product.kitchenPrinterCategoryId || 0,
      discountApplicable: product.discountApplicable ?? true,
    });

    // For Variants and Values
    for (const variant of product.productVariants || []) {
      variants.push({
        id: variant.id,
        name: variant.name,
        salePrice: variant.salePrice,
        productId: variant.productId,
        hasModifiers:
          variant.variantModifiersCustom?.modifierValueIds?.length > 0,
      });

      for (const variantValue of variant?.productVariantDetails || []) {
        variantsValues.push({
          id: variantValue?.id,
          optionId: variantValue.productOptionId,
          optionValueId: variantValue.productOptionValueId,
          variantId: variant.id,
        });
      }

      // For Variant Order Soruce Price
      for (const prodOrderSource of variant?.productOrderSources || []) {
        productOrderSoruce.push({
          id: prodOrderSource?.id,
          salePrice: prodOrderSource?.salePrice,
          name: prodOrderSource?.orderSource?.name,
          orderSourceId: prodOrderSource?.orderSourceId,
          variantId: prodOrderSource?.variantId,
          productId: product?.id,
        });
      }
      // For Variant Order Soruce Price
      for (const prodOrderType of variant?.productOrderTypes || []) {
        productOrderType.push({
          id: prodOrderType?.id,
          salePrice: prodOrderType?.price,
          orderType: prodOrderType?.orderType,
          variantId: prodOrderType?.variantId,
          productId: product?.id,
        });
      }
      // For Variant Modifier And Values
      if (variant?.variantModifiersCustom) {
        modifiers.push({
          modifierValueIds:
            variant?.variantModifiersCustom?.modifierValueIds.toString() || '',
          compulsoryModifiers:
            variant?.variantModifiersCustom?.compulsoryModifierIds.toString() ||
            '',
          productId: product.id,
          variantId: variant.id,
        });
      }
    }

    // For Product Order Soruce Price
    for (const prodOrderSource of product?.productOrderSources || []) {
      productOrderSoruce.push({
        id: prodOrderSource?.id,
        salePrice: prodOrderSource?.salePrice,
        name: prodOrderSource?.orderSource?.name,
        orderSourceId: prodOrderSource?.orderSourceId,
        variantId: 0,
        productId: product?.id,
      });
    }
    // For Variant Order Soruce Price
    for (const prodOrderType of product?.productOrderTypes || []) {
      productOrderType.push({
        id: prodOrderType?.id,
        salePrice: prodOrderType?.price,
        orderType: prodOrderType?.orderType,
        variantId: 0,
        productId: product?.id,
      });
    }

    // For Product Modifier And Values
    if (product?.productModifiersCustom) {
      modifiers.push({
        modifierValueIds:
          product?.productModifiersCustom?.modifierValueIds?.toString() || '',
        compulsoryModifiers:
          product?.productModifiersCustom?.compulsoryModifierIds?.toString() ||
          '',
        productId: product.id,
        variantId: 0,
      });
    }
    // for (const side of product.modifiers || []) {
    //   modifiers.push({
    //     id: side?.id,
    //     name: side?.modifier?.name,
    //     modifierId: side?.modifierId,
    //     position: side?.modifier?.position,
    //     compulsory: side?.compulsory,
    //     maxSelectionAllowed:
    //       side?.modifier?.maxSelectionAllowed === 0
    //         ? side?.modifier?.modifierValues.length
    //         : side?.modifier?.maxSelectionAllowed,
    //     productId: side?.productId,
    //     variantId: 0,
    //   });

    //   // eslint-disable-next-line no-restricted-syntax
    // }
  }
  const menu: PRODUCT_SYNC = {
    Products: productsSet,
    ProductVariants: variants,
    ProductVariantsValues: variantsValues,
    ProductModifiers: modifiers,
    ProductOrderSoruce: productOrderSoruce,

    ProductOrderType: productOrderType,
  };

  const finalResult = await insertProductsWithVariants(menu, {
    clearFirst,
  });
  // eslint-disable-next-line consistent-return
  return finalResult;
};
export default syncMenuMethod;

/**
 * Sync modifiers from getModifiers API into DB (standalone Modifiers + ModifierValues).
 * Expects data with items or modifiers array; each item has id, name, position, compulsory, maxSelectionAllowed, modifierValues.
 */
export const syncModifiersMethod = async (data: any): Promise<any> => {
  const modifiersRaw =
    data?.items ?? data?.result?.items ?? data?.modifiers ?? [];
  const list = Array.isArray(modifiersRaw) ? modifiersRaw : [];
  const modifiers: MODIFIER[] = [];
  const modifierValues: MODIFIER_VALUES[] = [];

  for (const mod of list) {
    const modifierId = mod?.id;
    modifiers.push({
      id: modifierId,
      name: mod?.name ?? '',
      description: mod?.description ?? '',
    });

    const values = mod?.modifierValues ?? [];
    for (const modiValue of values) {
      modifierValues.push({
        modifierValueId: modiValue?.id,
        modifierId: modifierId,
        name: modiValue?.name ?? '',
        salePrice: modiValue?.salePrice ?? 0,
        hasSubValues: !!modiValue?.modifierSubValues?.length,
        parentId: 0,
      });
      for (const sub of modiValue?.modifierSubValues ?? []) {
        modifierValues.push({
          modifierValueId: sub?.id,
          modifierId: modifierId,
          name: sub?.name ?? '',
          salePrice: sub?.salePrice ?? 0,
          hasSubValues: !!sub?.modifierSubValues?.length,
          parentId: modiValue?.id ?? 0,
        });
      }
    }
  }

  const payload = {
    Modifiers: modifiers,
    ModifierValues: modifierValues,
  };
  const finalResult = await insertModifiersOnly(payload);
  return finalResult;
};

/**
 * Sync variant options from getProductOptions API into DB (VariantOptions + VariantOptionValues).
 * Expects data with items or optionValues array; each item has id, name, description, optionValues.
 */
export const syncVariantOptionsMethod = async (data: any): Promise<any> => {
  const optionsRaw =
    data?.items ?? data?.result?.items ?? data?.productOptions ?? [];
  const list = Array.isArray(optionsRaw) ? optionsRaw : [];
  const variantOptions: { id: number; name?: string; description?: string }[] =
    [];
  const variantOptionValues: {
    id: number;
    name?: string;
    productOptionId: number;
  }[] = [];

  for (const opt of list) {
    const optionId = opt?.id;
    variantOptions.push({
      id: optionId,
      name: opt?.name ?? '',
      description: opt?.description ?? '',
    });
    const values = opt?.productOptionValues ?? opt?.productOptionValues ?? [];
    for (const val of values) {
      variantOptionValues.push({
        id: val?.id,
        name: val?.name ?? '',
        productOptionId: optionId,
      });
    }
  }

  const payload = {
    VariantOptions: variantOptions,
    VariantOptionValues: variantOptionValues,
  };
  const finalResult = await insertVariantOptionsOnly(payload);
  return finalResult;
};

export const syncLoyaltySettings = async (data: any) => {
  const { loyaltyPoints, rewards, loyaltyTiers } = data.loyaltyData;
  const { promotionsData } = data;

  const db = sqLiteClient.dB as SQLiteDatabase;

  const loyalty: any = {
    LoyaltyPoint: loyaltyPoints,
    LoyaltyReward: rewards,
    LoyaltyTier: loyaltyTiers,
  };

  try {
    // Clear and insert loyalty tables
    for (const table of Object.keys(loyalty)) {
      try {
        await db.exec(`DELETE FROM ${table}; VACUUM;`);

        const values = loyalty[table];
        if (values.length > 0) {
          for (const value of values) {
            await InsertInTransaction(db, value, table);
          }
          console.log(`${values.length} rows inserted in TABLE: ${table}`);
        }
      } catch (error) {
        console.error(`Error inserting into table ${table}:`, error);
        throw error;
      }
    }

    // Now handle promotions
    if (promotionsData && promotionsData.length > 0) {
      await db.exec(`DELETE FROM LoyaltyPromotion; VACUUM;`);

      const moldedPromotions = promotionsData.flatMap((promotion: any) => {
        return promotion.stores.map((store: any) => ({
          id: promotion.id,
          name: promotion.name,
          promotionType: promotion.promotionType,
          minimumSpend: promotion.minimumSpend,
          redemptionLimit: promotion.redemptionLimit,
          promotionStatus: promotion.promotionStatus,
          multiplierValue: promotion.multiplierValue,
          additionalPointsValue: promotion.additionalPointsValue,
          startDate: store.startDate || null,
          endDate: store.endDate || null,
          startTime: store.startTime || null,
          endTime: store.endTime || null,
          isSaturdayOn: store.isSaturdayOn ? 1 : 0,
          isSundayOn: store.isSundayOn ? 1 : 0,
          isMondayOn: store.isMondayOn ? 1 : 0,
          isTuesdayOn: store.isTuesdayOn ? 1 : 0,
          isWednesdayOn: store.isWednesdayOn ? 1 : 0,
          isThursdayOn: store.isThursdayOn ? 1 : 0,
          isFridayOn: store.isFridayOn ? 1 : 0,
          isActive: store.isActive ? 1 : 0,
        }));
      });

      for (const promo of moldedPromotions) {
        await InsertInTransaction(db, promo, 'LoyaltyPromotion');
      }
    }
  } catch (error) {
    console.error('Error syncing loyalty settings:', error);
  }

  return true;
};

export const syncStoreDealsMethod = async (data: any): Promise<any> => {
  const deals: DEALS[] = [];
  const dealProducts: DEAL_PRODUCTS[] = [];
  for (const deal of data.deals || []) {
    deals.push({
      id: deal?.id,
      name: deal?.name,
      startDate: moment(deal?.startDate).format('YYYY-MM-DD'),
      endDate: moment(deal?.endDate).format('YYYY-MM-DD'),
      startTime: deal?.startTime,
      endTime: deal?.endTime,
      weekday: deal?.weekDays
        ?.map((item: { weekDay: number }) => {
          return item?.weekDay;
        })
        .toString(),
    });

    for (const product of deal.discountProducts || []) {
      dealProducts.push({
        productId: product?.productId,
        quantity: product?.quantity,
        dealId: deal?.id,
        salePrice: product.newSalePrice,
        variantId: product.variantId,
        requiredQuantity: product.requiredQuantity ?? 0,
        optionKey: product.optionKey ?? 0,
        optionLabel: product.optionLabel ?? '',
      });
    }
  }
  const menu: Deals_Type = {
    Deal: deals,
    DealProduct: dealProducts,
  };
  await insertDeals(menu);
};

export const syncStoreLimitDiscountsMethod = async (data: any): Promise<any> => {
  const ProductDiscountsRaw = data?.productDiscounts;
  const OrderDiscountsRaw = data?.orderVoucherDiscounts;
  console.log(data);

  const productDiscounts: PRODUCT_DISCOUNT[] = [];
  const orderDiscounts: ORDER_DISCOUNT[] = [];

  const posLimitDiscounts: POS_LIMIT_DISCOUNT[] = [];

  for (const discount of OrderDiscountsRaw) {
    const {
      id,
      discountCode,
      name,
      discountNature,
      upperLimit,
      lowerLimit,
      type,
      natureValue,
      startDate,
      endDate,
      startTime,
      endTime,
    } = discount;
    let current = moment(startDate);
    const end =
      endDate !== '9999-12-31T23:59:59.9999999Z'
        ? moment(endDate).endOf('day')
        : moment(startDate).add(14, 'day');

    while (current.isBefore(end) || current.isSame(end, 'day')) {
      orderDiscounts.push({
        discountId: id,
        discountCode: discountCode || '',
        name,
        discountNature,
        upperLimit,
        lowerLimit,
        type,
        natureValue,
        startDate: current.utc().format('YYYY-MM-DD'),
        endDate: current.utc().format('YYYY-MM-DD'),
        startTime,
        endTime,
        weekday: current.isoWeekday(),
      });
      current.add(1, 'day');
    }
  }
  for (const discount of data.posDiscountLimit || []) {
    if (!discount) continue;
    let current = moment(discount.startDate);
    const end = discount.endDate
      ? moment(discount.endDate).endOf('day')
      : moment(discount.startDate).add(14, 'day');
    while (current.isBefore(end) || current.isSame(end, 'day')) {
      for (const roleDiscount of discount.roleDiscounts || []) {
        if (!roleDiscount) continue;
        for (const weekDay of discount?.weekDays || []) {
          if (
            !weekDay || current.isoWeekday() === 7
              ? 0 !== weekDay.weekDay
              : current.isoWeekday() !== weekDay.weekDay
          )
            continue;

          posLimitDiscounts.push({
            name: discount.name,
            percentageLimit: roleDiscount.percentageLimit,
            valueLimit: roleDiscount.valueLimit,
            discountNature: discount.discountNature,
            roleId: roleDiscount.roleId,
            roleName: roleDiscount.roleName,
            type: 5,
            natureValue: discount.natureValue,
            startDate: moment(current).format('YYYY-MM-DD'),
            endDate: moment(current).format('YYYY-MM-DD'),
            startTime: discount.startTime,
            endTime: discount.endTime,
            weekday: weekDay.weekDay,
            discountId: discount.id,
          });
        }
      }
      current.add(1, 'day');
    }
  }
  for (const discount of ProductDiscountsRaw) {
    const {
      id,
      name,
      discountNature,
      natureValue,
      startDate,
      endDate,
      startTime,
      endTime,
      weekDays,
      discountProducts,
    } = discount;

    const weekdayString =
      weekDays?.map((w: { weekDay: number }) => w.weekDay).toString() ?? '';

    for (const prod of discountProducts || []) {
      const {
        productId,
        salePrice,
        newSalePrice,
        variantId,
      }: {
        productId: number;
        salePrice: number;
        newSalePrice: number;
        variantId: number;
      } = prod;

      productDiscounts.push({
        discountId: id,
        name,
        discountNature,
        natureValue,
        startDate: moment(startDate).utc().format('YYYY-MM-DD'),
        endDate: moment(endDate ?? startDate)
          .utc()
          .format('YYYY-MM-DD'),
        startTime,
        endTime,
        weekday: weekdayString,
        productPrice: salePrice,
        productId,
        discountedPrice: newSalePrice ?? salePrice,
        variantId: variantId ?? 0,
      });
    }
  }
   console.log("discount",posLimitDiscounts);
   
  const menu: Discount_Type = {
    ProductDiscounts: productDiscounts,
    OrderLevelDiscounts: orderDiscounts,
    POSLimitDiscounts: posLimitDiscounts,
  };
  await insertDiscounts(menu);
};
