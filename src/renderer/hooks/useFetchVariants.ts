/* eslint-disable no-nested-ternary */
import { VARIANT_VALUE, VARIANT_WITH_VALUES } from 'utils/types';

export const getVariantsValues = async (variantId: number) => {
  const variantValues: VARIANT_VALUE[] = await window.app.executeCommand({
    sql: `Select * from ProductVariantsValues where variantId=${variantId}`,
    args: [],
  });

  return variantValues ?? [];
};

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
