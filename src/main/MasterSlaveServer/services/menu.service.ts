import { sqLiteClient } from '../../Database';
import DiscountService from './discount.service';
import { getVariantsValues } from './variants.service';
import { PRODUCT } from '../../../utils/types';
import executeFetchCommand from './servicesHelper';

const SLICE_PRODUCTS_SELECT = `
  SELECT
    P.*,
    C.id AS joinedCategoryId,
    C.name AS joinedCategoryName,
    C.position AS joinedCategoryPosition,
    IG.id AS joinedItemGroupId,
    IG.name AS joinedItemGroupName,
    IG.position AS joinedItemGroupPosition
  FROM Products P
  LEFT JOIN Categories C ON P.categoryId = C.id
  LEFT JOIN ItemGroups IG ON P.itemGroupId = IG.id
`;

const mapSliceProductRow = (row: any) => {
  const {
    joinedCategoryId,
    joinedCategoryName,
    joinedCategoryPosition,
    joinedItemGroupId,
    joinedItemGroupName,
    joinedItemGroupPosition,
    ...product
  } = row;
  return {
    ...product,
    categoryId: product.categoryId ?? joinedCategoryId,
    categoryName: product.categoryName ?? joinedCategoryName ?? '',
    categoryPosition:
      product.categoryPosition ?? Number(joinedCategoryPosition ?? 0),
    itemGroupId: product.itemGroupId ?? joinedItemGroupId,
    itemGroupName: product.itemGroupName ?? joinedItemGroupName ?? '',
    itemGroupPosition:
      product.itemGroupPosition ?? Number(joinedItemGroupPosition ?? 0),
  };
};

class MenuService {
  static async fetchItemGroups() {
    try {
      const itemGroups = await executeFetchCommand({
        sql: 'SELECT * FROM ItemGroups',
        type: 'all',
      });

      return itemGroups ?? [];
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async ProductVariantsValuesByVariant(id: string) {
    try {
      const ProductVariantsValue = await executeFetchCommand({
        sql: 'SELECT * FROM ProductVariantsValues WHERE variantId = ?',
        args: [id],
        type: 'all',
      });
      if (!ProductVariantsValue)
        throw new Error('No Product Variants Value found!');
      return ProductVariantsValue ?? [];
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async ProductVariantsOptions(payload: any) {
    const { variantId, productId, orderSourceId } = payload || {};

    try {
      let variants;

      if (variantId) {
        variants = await executeFetchCommand({
          sql: 'SELECT * FROM ProductVariants WHERE id = ?',
          args: [variantId],
          type: 'get',
        });
      } else if (orderSourceId === 0) {
        variants = await executeFetchCommand({
          sql: 'SELECT * FROM ProductVariants WHERE productId = ?',
          args: [productId],
          type: 'all',
        });
      } else {
        variants = await executeFetchCommand({
          sql: `
            SELECT
              P.hasModifiers,
              P.id,
              P.name,
              P.productId,
              P.salePrice,
              CASE
                WHEN POS.salePrice IS NOT NULL THEN POS.salePrice
                ELSE P.salePrice
              END AS salePrice
            FROM ProductVariants P
            LEFT JOIN ProductOrderSoruce POS
              ON P.productId = POS.productId
              AND P.id = POS.variantId
              AND POS.orderSourceId = ?
            WHERE P.productId = ?
          `,
          args: [orderSourceId, productId],
          type: 'all',
        });
      }

      return variants;
    } catch (error: any) {
      throw new Error(error.message);
    }
  }

  static async fetchCategory(id: string) {
    try {
      const Category = await executeFetchCommand({
        sql: 'SELECT * FROM Categories WHERE itemGroupId = ?',
        args: [id],
        type: 'all',
      });
      if (!Category) throw new Error('No Category found!');
      return Category ?? [];
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async fetchModifierByVariant(productId: number, variantId: number) {
    try {
      const ModifierByVariant = await executeFetchCommand({
        sql: 'SELECT * FROM Modifiers WHERE productId = ? AND variantId = ?',
        args: [productId, variantId],
        type: 'all',
      });
      if (!ModifierByVariant) throw new Error(`No Modifier's varaint found!`);
      return ModifierByVariant ?? [];
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async fetchModifierValueByModifier(modifierId: number) {
    try {
      const ModifierValue = await executeFetchCommand({
        sql: 'SELECT * FROM ModifierValues WHERE modifierId = ? AND parentId = 0',
        args: [modifierId],
        type: 'all',
      });
      if (!ModifierValue) throw new Error(`No Modifier's values found!`);
      return ModifierValue ?? [];
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async fetchModifierByProduct(id: string) {
    try {
      const ModifierByProduct = await executeFetchCommand({
        sql: 'SELECT * FROM Modifiers WHERE productId = ? AND variantId = 0',
        args: [id],
        type: 'all',
      });
      if (!ModifierByProduct) throw new Error('Modifier By Product found!');
      return ModifierByProduct ?? [];
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async fetchDealsQuery() {
    try {
      const deals = await executeFetchCommand({
        sql: 'SELECT * FROM Deal',
        type: 'all',
      });
      return deals ?? [];
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async fetchDealsDataProductVariantDeal({
    dealId,
    variantId,
    productId,
  }: {
    productId: number;
    dealId: number;
    variantId: string;
  }): Promise<any> {
    try {
      let query = `
        SELECT 
          Deal.*, 
          DealProduct.quantity AS quantity,
          DealProduct.salePrice AS dealProductSalePrice,
          DealProduct.requiredQuantity AS dealProductRequiredQuantity,
          DealProduct.optionKey AS dealProductOptionKey
        FROM 
          Deal
        INNER JOIN 
          DealProduct 
        ON 
          DealProduct.dealId = Deal.id 
          AND DealProduct.productId = ?
        WHERE 
          Deal.id = ?
      `;
      const args: any[] = [productId, dealId];

      if (variantId !== 'null') {
        query += ` AND DealProduct.variantId = ?`;
        args.push(variantId);
      }

      const results = await executeFetchCommand({
        sql: query,
        args,
        type: 'all',
      });

      return results;
    } catch (error: any) {
      console.error('Error fetching deal:', error.message);
      throw new Error(
        error.message || 'Failed to fetch deal with product and variant',
      );
    }
  }

  /** All DealProduct rows for a deal — used to compute total deal sale price. */
  static async fetchDealProductsByDealId(dealId: number): Promise<any[]> {
    const rows = await executeFetchCommand({
      sql: 'SELECT * FROM DealProduct WHERE dealId = ?',
      args: [dealId],
      type: 'all',
    });
    return rows ?? [];
  }

  /** Sum of (salePrice × requiredQuantity) per row; requiredQuantity falls back to 1. */
  static computeDealSalePriceSum(rows: any[]): number {
    if (!rows?.length) return 0;
    return rows.reduce((sum, r: any) => {
      const sp = Number(r.salePrice) || 0;
      const rq = Number(r.requiredQuantity);
      const mult = rq > 0 ? rq : 1;
      return sum + sp * mult;
    }, 0);
  }

  /**
   * Default deal price for listing:
   * pick one DealProduct row per optionKey (first by id), then sum `salePrice`.
   */
  static computeDealDefaultPriceByOptionKey(rows: any[]): number {
    if (!rows?.length) return 0;
    const byOptionKey = new Map<string, any>();
    const sorted = [...rows].sort(
      (a, b) => (Number(a?.salePrice) || 0) - (Number(b?.salePrice) || 0),
    );
    for (const row of sorted) {
      const key = String(row?.optionKey ?? '0');
      if (!byOptionKey.has(key)) byOptionKey.set(key, row);
    }
    let total = 0;
    byOptionKey.forEach((row) => {
      total += Number(row?.salePrice) || 0;
    });
    return total;
  }

  static async fetchModifierSubValue(modifierId: number, parentId: number) {
    try {
      const conditions: string[] = [];
      const args: any[] = [];
      if (modifierId) {
        conditions.push('modifierId = ?');
        args.push(modifierId);
      }
      if (parentId) {
        conditions.push('parentId = ?');
        args.push(parentId);
      }
      const sql =
        conditions.length > 0
          ? `SELECT * FROM ModifierValues WHERE ${conditions.join(' AND ')}`
          : 'SELECT * FROM ModifierValues';
      const ModifierSubValue = await executeFetchCommand({
        sql,
        args,
        type: 'all',
      });
      if (!ModifierSubValue) throw new Error(`No Modifier's sub value found!`);
      return ModifierSubValue ?? [];
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async ProductsByCategoryId(categoryId: number) {
    try {
      const prodcutsByCategory = await executeFetchCommand({
        sql: 'SELECT * FROM Products WHERE categoryId = ?',
        args: [categoryId],
        type: 'all',
      });
      if (!prodcutsByCategory) throw new Error(`No Products found!`);
      return prodcutsByCategory ?? [];
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async ProductById({ productId }: { productId: number }) {
    try {
      const productById = await executeFetchCommand({
        sql: 'SELECT * FROM Products WHERE id = ?',
        args: [productId],
        type: 'get',
      });
      if (!productById) throw new Error(`No Products found!`);
      return productById;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
  static async VariantsByProductId(productId: number) {
    try {
      const variants = await executeFetchCommand({
        sql: 'SELECT * FROM ProductVariants WHERE productId = ?',
        args: [productId],
        type: 'all',
      });
      if (!variants) throw new Error(`No Variants found!`);
      return variants ?? [];
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async allOptions(paylaod: any) {
    const db = sqLiteClient.dB as any;

    const { productId, orderSourceId, variantId } = paylaod || {};

    try {
      const getVariantsValues = (variantId: number) => {
        return new Promise((resolve, reject) => {
          db.all(
            `SELECT * FROM ProductVariantsValues WHERE variantId = ?`,
            [variantId],
            (err: any, rows: any) => {
              if (err) {
                reject(err);
              } else {
                resolve(rows);
              }
            },
          );
        });
      };
      let getVariantQuery;
      if (variantId) {
        getVariantQuery = `SELECT * FROM ProductVariants WHERE id = ?`;
      } else if (orderSourceId === '0') {
        getVariantQuery = `SELECT * FROM ProductVariants WHERE productId = ?`;
      } else {
        getVariantQuery = `
        SELECT P.hasModifiers, P.id, P.name, P.productId, P.salePrice,
        CASE WHEN POS.salePrice IS NOT NULL THEN POS.salePrice ELSE P.salePrice END AS salePrice
        FROM ProductVariants P
        LEFT JOIN ProductOrderSoruce POS ON P.productId = POS.productId AND P.id = POS.variantId
        AND POS.orderSourceId = ?
        WHERE P.productId = ?`;
      }

      const variants = (await new Promise((resolve, reject) => {
        db.all(
          getVariantQuery,
          variantId ? [variantId] : [orderSourceId, productId],
          (err: any, rows: any) => {
            if (err) {
              reject(err);
            } else {
              resolve(rows);
            }
          },
        );
      })) as any;

      // return segregatedVariants;
      return variants;
    } catch (ex: any) {
      throw new Error(`SQLiteClient: ${ex.message}`);
    }
  }

  static async fetchAllProductsData({
    categoryId,
    itemGroupId,
    orderSourceId,
    orderType,
    type = 'products',
  }: {
    categoryId: number;
    itemGroupId: number;
    orderSourceId?: number;
    orderType?: number;
    type?: 'products' | 'deals';
  }) {
    try {
      const query =
        type === 'deals'
          ? `
      SELECT Products.*,
        DealProduct.salePrice AS salePrice,
        DealProduct.quantity AS quantity,
        DealProduct.optionKey AS optionKey,
        DealProduct.requiredQuantity AS requiredQuantity,
        DealProduct.optionLabel AS optionLabel,
        DealProduct.variantId AS variantId,
        Categories.name AS categoryName,
        ItemGroups.name AS itemGroupName,
        Categories.id AS categoryId,
        ItemGroups.id AS itemGroupId,
        ProductVariants.name AS variantName
        , Categories.imgURL AS categoryImgURL
      FROM DealProduct  
      INNER JOIN Products ON DealProduct.productId = Products.id 
      INNER JOIN Deal ON Deal.id = ?
      LEFT JOIN ProductVariants ON ProductVariants.id = DealProduct.variantId
      INNER JOIN Categories ON Products.categoryId = Categories.id
      INNER JOIN ItemGroups ON Products.itemGroupId = ItemGroups.id
      WHERE dealId = ?
      ORDER BY Products.position ASC
    `
          : orderSourceId
            ? `
        SELECT DISTINCT
          P.categoryId,
          C.name AS categoryName,
          P.code,
          P.description,
          P.hasModifiers,
          P.hasVariants,
          P.id,
          P.itemGroupId,
          IG.name AS itemGroupName,
          P.kitchenPrinterCategoryId,
          P.name,
          P.position,
          P.preparationTime,
          P.taxId,
          CASE 
            WHEN POS.salePrice IS NOT NULL AND P.hasVariants = 0 
              THEN POS.salePrice 
            ELSE P.salePrice 
          END AS salePrice
        FROM Products P
        INNER JOIN Categories C
          ON C.id = P.categoryId
        INNER JOIN ItemGroups IG
          ON IG.id = P.itemGroupId
        LEFT JOIN ProductOrderSoruce POS 
          ON P.id = POS.productId
          AND POS.orderSourceId = ?
        WHERE P.itemGroupId = ? 
        AND P.categoryId = ?
        ORDER BY P.position ASC
      `
            : `
        SELECT 
          P.*,
          C.name AS categoryName,
          IG.name AS itemGroupName,
          COALESCE(POT.salePrice, P.salePrice) AS salePrice
        FROM Products P
        INNER JOIN Categories C
          ON C.id = P.categoryId
        INNER JOIN ItemGroups IG
          ON IG.id = P.itemGroupId
        LEFT JOIN ProductOrderType POT 
          ON POT.productId = P.id 
          AND POT.orderType = ?
        WHERE P.itemGroupId = ? 
        AND P.categoryId = ?
        ORDER BY P.position ASC
      `;

      const results =
        type === 'deals'
          ? await executeFetchCommand({
              sql: query,
              args: [categoryId, categoryId],
              type: 'all',
            })
          : orderSourceId
            ? await executeFetchCommand({
                sql: query,
                args: [orderSourceId, itemGroupId, categoryId],
                type: 'all',
              })
            : await executeFetchCommand({
                sql: query,
                args: [orderType ?? -1, itemGroupId, categoryId],
                type: 'all',
              });

      const discountPromise = results?.map(async (prod: PRODUCT) => {
        const discount = prod?.hasVariants
          ? null
          : await DiscountService.getValidProductDiscount(prod?.id);

        return {
          ...prod,
          hasModifiers: Boolean(prod.hasModifiers),
          hasVariants: Boolean(prod.hasVariants),
          discountApplicable: discount !== null || prod.discountApplicable,
          productDiscount: discount,
        };
      });

      const result = Promise?.all(discountPromise ?? [])?.then((res: any) => {
        return res;
      });
      const data = await result;
      return data;
    } catch (error: any) {
      console.error('Error fetching products:', error);
      throw new Error('Failed to fetch products');
    }
  }

  static async DealsProductsByCategory({ categoryId }: { categoryId: number }) {
    try {
      const query = `SELECT Products.*,
        DealProduct.salePrice AS salePrice,
        DealProduct.quantity AS quantity,
        Deal.salePrice As dealPrice,
        DealProduct.variantId As variantId,
        Categories.name AS categoryName,
        ItemGroups.name AS itemGroupName,
        Categories.id AS categoryId,
        ItemGroups.id AS itemGroupId,
        ProductVariants.name AS variantName
        FROM 
        DealProduct  
        INNER JOIN Products ON DealProduct.productId = Products.id 
        INNER JOIN Deal ON Deal.id = ?
        LEFT JOIN ProductVariants ON ProductVariants.id = DealProduct.variantId
        INNER JOIN Categories ON Products.categoryId = Categories.id
        INNER JOIN ItemGroups ON Products.itemGroupId = ItemGroups.id
        where dealId = ?`;

      const results = await executeFetchCommand({
        sql: query,
        args: [categoryId, categoryId],
        type: 'all',
      });

      return results; // Return the result of the query
    } catch (error: any) {
      console.error('Error fetching products:', error);
      throw new Error('Failed to fetch deals products');
    }
  }
  static async getSeedingDataForModifiers({
    productId,
    variantId,
    compulsory,
  }: {
    productId: number;
    variantId?: number;
    compulsory: boolean;
  }) {
    try {
      const vid = variantId ?? 0;

      const rawProdModifiers = await executeFetchCommand({
        sql: `SELECT id, productId, variantId, modifierValueIds, compulsoryModifiers
              FROM ProductModifiers
              WHERE productId = ? AND variantId = ?`,
        args: [productId, vid],
        type: 'all',
      });

      // Convert comma-separated string of IDs to number[]
      const idsFromString = (val: unknown): number[] => {
        if (val == null || val === '') return [];
        if (Array.isArray(val))
          return val.map(Number).filter((n) => !Number.isNaN(n));
        const str = String(val).trim();
        if (!str) return [];
        return str
          .split(',')
          .map((s) => Number(s.trim()))
          .filter((n) => !Number.isNaN(n));
      };

      const prodModifiers = (rawProdModifiers as any[]).map((row: any) => ({
        ...row,
        modifierValueIds: idsFromString(row.modifierValueIds),
        compulsoryModifiers: idsFromString(row.compulsoryModifiers),
      }));

      if (compulsory) {
        // Compulsory case: return modifier + modifier value + modifierValueId
        // only for modifier values that have a sub-value in the compulsoryModifiers array.
        const compulsoryIds = prodModifiers.flatMap(
          (p: any) => p.compulsoryModifiers,
        );
        const allValueIds = prodModifiers.flatMap(
          (p: any) => p.modifierValueIds,
        );

        if (allValueIds.length === 0) return [];

        const valueRows = await executeFetchCommand({
          sql: `SELECT * FROM ModifierValues WHERE modifierValueId IN (${allValueIds
            .map(() => '?')
            .join(', ')})`,
          args: allValueIds,
          type: 'all',
        });
        const modifierIds = [
          ...new Set((valueRows as any[]).map((r: any) => r.modifierId)),
        ];
        if (modifierIds.length === 0) return [];

        const result: any[] = [];
        for (const modifierId of modifierIds) {
          const modifier = await executeFetchCommand({
            sql: 'SELECT * FROM Modifiers WHERE id = ?',
            args: [modifierId],
            type: 'get',
          });
          if (!modifier) continue;

          const topLevelValues = await executeFetchCommand({
            sql: 'SELECT * FROM ModifierValues WHERE modifierId = ? AND parentId = 0',
            args: [modifierId],
            type: 'all',
          });

          const modifierValuesWithSubs: any[] = [];
          for (const val of topLevelValues as any[]) {
            const subValues = await executeFetchCommand({
              sql: 'SELECT * FROM ModifierValues WHERE parentId = ?',
              args: [val.modifierValueId],
              type: 'all',
            });
            const subValuesPlain = (subValues as any[]).map((s: any) => ({
              ...s,
              subValues: [],
              isCompulsory: compulsoryIds.includes(s.modifierValueId) ? 1 : 0,
            }));
            const hasCompulsorySub =
              compulsoryIds.length === 0 ||
              subValuesPlain.some((s: any) =>
                compulsoryIds.includes(s.modifierValueId),
              );
            if (!hasCompulsorySub) continue;

            const valIdComp = val.modifierValueId ?? val.id;
            modifierValuesWithSubs.push({
              ...val,
              modifierValueId: valIdComp,
              isCompulsory: compulsoryIds.includes(val.modifierValueId) ? 1 : 0,
              subValues: subValuesPlain,
            });
          }

          if (modifierValuesWithSubs.length > 0) {
            result.push({
              ...modifier,
              modifierValues: modifierValuesWithSubs,
            });
          }
        }
        return result;
      }

      // Else case (non-compulsory): from the SELECT (id, productId, variantId, modifierValueIds, compulsoryModifiers)
      // 1) Get modifier values from modifierValueIds
      // 2) Get modifiers from those modifier values (via modifierId)
      const compulsoryIds = prodModifiers.flatMap(
        (p: any) => p.compulsoryModifiers,
      );
      const modifierValueIdsFromSelect = prodModifiers.flatMap(
        (p: any) => p.modifierValueIds,
      );
      if (modifierValueIdsFromSelect.length === 0) return [];

      // 1) Get modifier values (ModifierValues rows for ids in modifierValueIds from SELECT)
      const modifierValues = await executeFetchCommand({
        sql: `SELECT * FROM ModifierValues WHERE modifierValueId IN (${modifierValueIdsFromSelect
          .map(() => '?')
          .join(', ')})`,
        args: modifierValueIdsFromSelect,
        type: 'all',
      });
      if (!modifierValues.length) return [];

      const modifierIdsFromValues = [
        ...new Set((modifierValues as any[]).map((r: any) => r.modifierId)),
      ];
      if (!modifierIdsFromValues.length) return [];

      const modifiers = await executeFetchCommand({
        sql: `SELECT * FROM Modifiers WHERE id IN (${modifierIdsFromValues
          .map(() => '?')
          .join(', ')})`,
        args: modifierIdsFromValues,
        type: 'all',
      });
      if (!modifiers.length) return [];

      const result: any[] = [];
      for (const modifier of modifiers as any[]) {
        const modifierId = modifier.id;
        const topLevelValues = await executeFetchCommand({
          sql: 'SELECT * FROM ModifierValues WHERE modifierId = ? AND parentId = 0',
          args: [modifierId],
          type: 'all',
        });

        const modifierValuesWithSubs: any[] = [];
        for (const val of topLevelValues as any[]) {
          const subValues = await executeFetchCommand({
            sql: 'SELECT * FROM ModifierValues WHERE parentId = ?',
            args: [val.modifierValueId ?? val.id],
            type: 'all',
          });
          const subValuesPlain = (subValues as any[]).map((s: any) => ({
            ...s,
            subValues: [],
            isCompulsory: compulsoryIds.includes(s.modifierValueId) ? 1 : 0,
          }));
          const valId = val.modifierValueId ?? val.id;
          const hasLinked =
            modifierValueIdsFromSelect.includes(valId) ||
            subValuesPlain.some((s: any) =>
              modifierValueIdsFromSelect.includes(s.modifierValueId),
            );
          if (!hasLinked) continue;

          modifierValuesWithSubs.push({
            ...val,
            modifierValueId: valId,
            isCompulsory: compulsoryIds.includes(val.modifierValueId) ? 1 : 0,
            subValues: subValuesPlain,
          });
        }

        if (modifierValuesWithSubs.length > 0) {
          result.push({
            ...modifier,
            modifierValues: modifierValuesWithSubs,
          });
        }
      }
      return result;
    } catch (error: any) {
      console.error('Error fetching seeding data for modifiers:', error);
      throw new Error('Failed to fetch seeding data for modifiers');
    }
  }

  static async getRightModifiersFromSelection({
    productId,
    selectionNames,
  }: {
    productId: number;
    selectionNames: string[];
  }) {
    try {
      if (!productId) {
        throw new Error('Product ID is required');
      }
      if (!Array.isArray(selectionNames) || selectionNames.length === 0) {
        throw new Error('selectionNames array is required');
      }

      const normalizedSelectionNames = selectionNames
        .map((s) =>
          String(s || '')
            .trim()
            .toLowerCase(),
        )
        .filter((s) => s.length > 0);

      if (!normalizedSelectionNames.length) {
        throw new Error('selectionNames cannot be empty');
      }

      const variants = await executeFetchCommand({
        sql: 'SELECT * FROM ProductVariants WHERE productId = ?',
        args: [productId],
        type: 'all',
      });

      if (!variants.length) {
        return {
          isSuccess: false,
          message: 'No variants found for selected product',
          matchedVariant: null,
          compulsoryModifiers: [],
        };
      }

      const variantsWithValues = await Promise.all(
        variants.map(async (variant: any) => {
          const variantValues = await getVariantsValues(variant.id);
          const valueNames = (variantValues || []).map((v: any) =>
            String(v?.name || '')
              .trim()
              .toLowerCase(),
          );
          return {
            ...variant,
            variantValues,
            valueNames,
          };
        }),
      );

      const matchedVariant =
        variantsWithValues.find((variant: any) => {
          const names = new Set(variant.valueNames);
          return normalizedSelectionNames.every((name) => names.has(name));
        }) || null;

      if (!matchedVariant) {
        return {
          isSuccess: false,
          message: 'No matching variant found for provided selection names',
          matchedVariant: null,
          compulsoryModifiers: [],
        };
      }

      const compulsoryModifiers = await MenuService.getSeedingDataForModifiers({
        productId,
        variantId: Number(matchedVariant.id),
        compulsory: true,
      });

      return {
        isSuccess: true,
        message: 'Matching variant and compulsory modifiers fetched',
        matchedVariant: {
          id: matchedVariant.id,
          name: matchedVariant.name,
          productId: matchedVariant.productId,
          hasModifiers: matchedVariant.hasModifiers,
          salePrice: matchedVariant.salePrice,
          variantValues: matchedVariant.variantValues,
        },
        compulsoryModifiers,
      };
    } catch (error: any) {
      throw new Error(error?.message || 'Failed to fetch right modifiers');
    }
  }

  static async fetchProductsWithVariants(
    products: Array<{ productId: number; variantId?: number }>,
  ) {
    try {
      if (!products || products.length === 0) {
        return [];
      }

      // Fetch all products and their variants
      const productsWithVariants = await Promise.all(
        products.map(async ({ productId, variantId }) => {
          try {
            // Fetch product
            const product = await executeFetchCommand({
              sql: 'SELECT * FROM Products WHERE id = ?',
              args: [productId],
              type: 'get',
            });

            if (!product) {
              return {
                productId,
                variantId: variantId ?? null,
                product: null,
                variants: [],
                error: 'Product not found',
              };
            }

            const productData = product;

            // Fetch variants based on whether variantId is provided
            let variants: any[] = [];

            if (variantId) {
              const variant = await executeFetchCommand({
                sql: 'SELECT * FROM ProductVariants WHERE id = ?',
                args: [variantId],
                type: 'get',
              });

              if (variant) {
                const variantValues = await getVariantsValues(variantId);
                variants.push({
                  ...variant,
                  variantValues,
                });
              }
            }

            return {
              productId,
              variantId: variantId ?? null,
              product: productData,
              variants,
            };
          } catch (error: any) {
            console.error(
              `Error fetching product ${productId} with variants:`,
              error,
            );
            return {
              productId,
              product: null,
              variants: [],
              error: error.message || 'Failed to fetch product',
            };
          }
        }),
      );

      return productsWithVariants;
    } catch (error: any) {
      console.error('Error fetching products with variants:', error);
      throw new Error('Failed to fetch products with variants');
    }
  }

  static async fetchByUniqueIdsAndOrder(payload: {
    uniqueIds: Array<{ productId: number; variantId: number }>;
    orderType?: number;
    orderSource?: number;
  }) {
    const { uniqueIds = [], orderType, orderSource } = payload ?? {};
    const data: Array<{
      productId: number;
      variantId: number;
      salePrice: number;
    }> = [];

    for (const { productId, variantId } of uniqueIds) {
      let salePrice: number | null = null;
      const vid = variantId ?? 0;

      if (orderSource != null) {
        const posRow = await executeFetchCommand({
          sql: `SELECT salePrice FROM ProductOrderSoruce
                WHERE productId = ? AND variantId = ? AND orderSourceId = ?
                LIMIT 1`,
          args: [productId, vid, orderSource],
          type: 'get',
        });

        if (posRow?.salePrice != null) {
          salePrice = Number(posRow.salePrice);
        } else {
          if (vid !== 0) {
            const variant = await executeFetchCommand({
              sql: 'SELECT salePrice FROM ProductVariants WHERE id = ? AND productId = ?',
              args: [vid, productId],
              type: 'get',
            });
            salePrice =
              variant?.salePrice != null ? Number(variant.salePrice) : null;
          } else {
            const product = await executeFetchCommand({
              sql: 'SELECT salePrice FROM Products WHERE id = ?',
              args: [productId],
              type: 'get',
            });
            salePrice =
              product?.salePrice != null ? Number(product.salePrice) : null;
          }
        }
      } else {
        if (orderType != null) {
          const potRow = await executeFetchCommand({
            sql: `SELECT salePrice FROM ProductOrderType
             WHERE productId = ? AND variantId = ? AND orderType = ?
             LIMIT 1`,
            args: [productId, vid, orderType],
            type: 'get',
          });
          if (potRow?.salePrice != null) {
            salePrice = Number(potRow.salePrice);
          }
        }
        if (salePrice == null && vid !== 0) {
          const variant = await executeFetchCommand({
            sql: 'SELECT salePrice FROM ProductVariants WHERE id = ? AND productId = ?',
            args: [vid, productId],
            type: 'get',
          });
          salePrice =
            variant?.salePrice != null ? Number(variant.salePrice) : null;
        }
        if (salePrice == null) {
          const product = await executeFetchCommand({
            sql: 'SELECT salePrice FROM Products WHERE id = ?',
            args: [productId],
            type: 'get',
          });
          salePrice =
            product?.salePrice != null ? Number(product.salePrice) : null;
        }
      }

      data.push({
        productId,
        variantId: vid,
        salePrice: salePrice ?? 0,
      });
    }

    return { uniqueIds, orderType, orderSource, data };
  }

  static async fetchProductByName({ name }: { name: string }) {
    try {
      const productByName = await executeFetchCommand({
        sql: 'SELECT * FROM Products WHERE name = ?',
        args: [name],
        type: 'get',
      });
      if (!productByName) throw new Error(`No Products found!`);
      return productByName;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async getAllProductsWithModifiers() {
    try {
      const products = await executeFetchCommand({
        sql: 'SELECT id, name, hasModifiers FROM Products WHERE hasModifiers = 1',
        type: 'all',
      });
      if (!products) throw new Error('No products found!');
      return (products ?? []).map((row: any) => ({
        id: row.id,
        name: row.name,
        hasModifiers: Boolean(row.hasModifiers),
      }));
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async getAllProductsForSlice() {
    try {
      const allProducts = await executeFetchCommand({
        sql: `${SLICE_PRODUCTS_SELECT} WHERE P.hasVariants = 1 AND P.name NOT LIKE '%Custom%'`,
        type: 'all',
      });
      const sliceProduct = await executeFetchCommand({
        sql: `${SLICE_PRODUCTS_SELECT} WHERE P.name LIKE '%Slice%'`,
        type: 'all',
      });
      if (!allProducts) throw new Error(`No Products found!`);
      const merged = [...(allProducts ?? []), ...(sliceProduct ?? [])];
      return merged.map(mapSliceProductRow);
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async getModifiers() {
    try {
      const db = sqLiteClient.dB as any;
      const getModifiersQuery = `
      SELECT 
        m.*,
        (
          SELECT json(
            json_group_array(
              json_object(
                'id', mv.id,
                'modifierValueId', mv.modifierValueId,
                'name', mv.name,
                'salePrice', mv.salePrice,
                'hasSubValues', mv.hasSubValues,
                'parentId', mv.parentId
              )
            )
          )
          FROM ModifierValues mv
          WHERE mv.modifierId = m.id
        ) as modifierValues
      FROM Modifiers m
    `;

      const modifiers = await db.all(getModifiersQuery);

      // SQLite's better-sqlite3 might still return as string, so parse just in case
      return modifiers.map((mod: { modifierValues: string }) => ({
        ...mod,
        modifierValues:
          typeof mod.modifierValues === 'string'
            ? JSON.parse(mod.modifierValues || '[]')
            : mod.modifierValues || [],
      }));
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
}

export default MenuService;
