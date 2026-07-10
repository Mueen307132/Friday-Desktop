import { getValidVariantDiscount } from '../../../main/Database/Services/discount.service';
import { VARIANT_VALUE, VARIANT_WITH_VALUES } from '../../../utils/types';
import executeFetchCommand from './servicesHelper';

export const segregateDataByVariantName = (variants: VARIANT_WITH_VALUES[]) => {
  try {
    const segregatedData: Record<string, VARIANT_VALUE[][]> = {};

    variants?.forEach((variant) => {
      try {
        [...(variant?.variantValues || [])]
          ?.sort((a: any, b: any) => {
            try {
              return a?.variantValueId - b?.variantValueId;
            } catch (error: any) {
              console.error('Error in sorting variantValues:', error.message);
              throw new Error(`Error sorting variantValues: ${error.message}`);
            }
          })
          ?.forEach((variantValue: any) => {
            try {
              let optionName = variantValue?.variantName;
              let originalValue = variantValue?.originalValueId;

              if (!segregatedData[optionName]) {
                segregatedData[optionName] = [[]];
              }

              if (
                ![...(segregatedData[optionName][0] || [])]?.some(
                  ({ originalValueId }: VARIANT_VALUE) =>
                    originalValueId === originalValue,
                )
              ) {
                segregatedData[optionName][0]?.push({ ...variantValue });
              }
            } catch (error: any) {
              console.error(
                'Error in processing individual variantValue:',
                variantValue,
                error.message,
              );
              throw new Error(
                `Error processing variantValue: ${error.message}`,
              );
            }
          });
      } catch (error: any) {
        console.error('Error in processing individual variant:', variant);
        throw new Error(`Error processing variant: ${error.message}`);
      }
    });

    try {
      return Object?.entries(segregatedData ?? {})?.map(([key, value]) => ({
        title: key,
        data: value,
      }));
    } catch (error: any) {
      console.error(
        'Error mapping segregatedData to desired structure:',
        error.message,
      );
      throw new Error(`Error mapping segregatedData: ${error.message}`);
    }
  } catch (error: any) {
    console.error('Error in segregateDataByVariantNames:', error.message);
    throw new Error(error.message);
  }
};
export const getVariantsValues = async (
  variantId: number,
): Promise<
  {
    id: number;
    name: string;
    variantValueId: number;
    originalValueId: number;
    variantName: string;
    variantId: number;
  }[]
> => {
  try {
    const variantValues = await executeFetchCommand({
      sql: 'SELECT * FROM ProductVariantsValues WHERE variantId = ?',
      args: [variantId],
      type: 'all',
    });
    if (!variantValues?.length) return [];

    const optionValueIds = [
      ...new Set((variantValues as any[]).map((v) => v.optionValueId)),
    ];
    const optionIds = [
      ...new Set((variantValues as any[]).map((v) => v.optionId)),
    ];

    const optionValues =
      optionValueIds.length > 0
        ? await executeFetchCommand({
            sql: `SELECT * FROM VariantOptionValues WHERE id IN (${optionValueIds
              .map(() => '?')
              .join(', ')})`,
            args: optionValueIds,
            type: 'all',
          })
        : [];

    const options =
      optionIds.length > 0
        ? await executeFetchCommand({
            sql: `SELECT * FROM VariantOptions WHERE id IN (${optionIds
              .map(() => '?')
              .join(', ')})`,
            args: optionIds,
            type: 'all',
          })
        : [];

    const optionValueMap = (optionValues as any[]).reduce(
      (acc: Record<number, any>, row) => {
        acc[row.id] = row;
        return acc;
      },
      {},
    );
    const optionMap = (options as any[]).reduce(
      (acc: Record<number, any>, row) => {
        acc[row.id] = row;
        return acc;
      },
      {},
    );

    return (variantValues as any[]).map((row) => {
      const optionValue = optionValueMap[row.optionValueId];
      const option = optionMap[row.optionId];
      const variantName = option?.name ?? '';
      const name = optionValue?.name ?? '';
      return {
        id: row.id,
        name,
        variantValueId: row.optionId,
        originalValueId: row.optionValueId,
        variantName,
        variantId: row.variantId,
      };
    });
  } catch (error: any) {
    throw new Error(`Failed to fetch variant values: ${error.message}`);
  }
};

export const fetchAllVariants = async ({
  productId,
  orderSourceId,
  variantId,
}: {
  productId: number;
  orderSourceId: string;
  variantId?: number;
}) => {
  try {
    let variantResponse: any[] = [];

    if (variantId) {
      variantResponse = await executeFetchCommand({
        sql: `SELECT
        PV.*,
        PM.modifierValueIds as modifierValueIds,
        PM.compulsoryModifiers as compulsoryModifiers,
        PV.salePrice AS salePrice
     FROM ProductVariants PV
      LEFT JOIN ProductModifiers PM 
        ON PM.variantId = PV.id AND PM.productId = PV.productId
     WHERE PV.id = ?`,
        args: [variantId],
        type: 'all',
      });
    } else if (orderSourceId === '0') {
      variantResponse = await executeFetchCommand({
        sql: `SELECT 
         PV.*, 
          PM.modifierValueIds as modifierValueIds,
        PM.compulsoryModifiers as compulsoryModifiers,
        PV.salePrice AS salePrice
       FROM ProductVariants PV
          LEFT JOIN ProductModifiers PM 
        ON PM.variantId = PV.id AND PM.productId = PV.productId
       WHERE PV.productId = ?`,
        args: [productId],
        type: 'all',
      });
    } else {
      variantResponse = await executeFetchCommand({
        sql: `SELECT
            P.hasModifiers,
            P.id,
            P.name,
            P.productId,
            P.salePrice,
            CASE WHEN POS.salePrice IS NOT NULL THEN POS.salePrice ELSE P.salePrice END AS salePrice
          FROM ProductVariants P
          LEFT JOIN ProductOrderSoruce POS ON P.productId = POS.productId AND P.id = POS.variantId
          AND POS.orderSourceId = ?
          WHERE P.productId = ?`,
        args: [orderSourceId, productId],
        type: 'all',
      });
    }

    const variantsValue = await Promise.all(
      variantResponse?.map(async (variant: any) => {
        const variantValues = await getVariantsValues(variant.id);
        const discount = await getValidVariantDiscount(productId, variant.id);

        return { ...variant, discount, variantValues };
      }),
    );

    return {
      data: variantsValue,
      variants: segregateDataByVariantName(variantsValue),
    };
  } catch (error: any) {
    console.error('Error fetching variants:', error);
    return {
      data: [],
      variants: [],
      error: new Error(`SQLiteClient: ${error.message}`),
    };
  }
};
