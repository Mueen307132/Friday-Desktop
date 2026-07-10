import { useEffect } from 'react';
import {
  useFetchProductsWithModifiersQuery,
  useLazyFetchModifiersForSeedingQuery,
} from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';

/**
 * Runs once after the product list loads and silently warms the RTK Query
 * modifier-seeding cache for every product that has modifiers (variantId=0).
 * This ensures ModifierCard can read compulsory IDs synchronously from the
 * store without triggering any additional network requests.
 */
function VariantOptionsPrefetcher() {
  const { data: products } = useFetchProductsWithModifiersQuery({});
  const [fetchModifiersForSeeding] = useLazyFetchModifiersForSeedingQuery();

  useEffect(() => {
    if (!Array.isArray(products) || products.length === 0) return;
    const run = async () => {
      for (const product of products) {
        await fetchModifiersForSeeding({
          productId: product.id,
          variantId: 0,
          compulsory: false,
        });
      }
    };
    run();
  }, [products]);

  return null;
}

export default VariantOptionsPrefetcher;
