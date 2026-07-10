import express from 'express';
import { MenuController } from '../controllers/index';

const router = express.Router();

router.get('/itemGroups', MenuController.fetchItemGroups);
router.get('/category/:id', MenuController.fetchCategory);
router.get('/deals', MenuController.fetchDealsQuery);
router.get('/dealsData', MenuController.fetchDealsData); // query params: variantId, productId, dealId
router.get('/productById', MenuController.productById); // query params: productId
router.get('/modifierByProduct/:id', MenuController.fetchModifierByProduct);

router.get('/modifierByVariant', MenuController.fetchModifierByVariant); // query params:     productId, variantId
router.get(
  '/modifierValueByModifier',
  MenuController.fetchModifierValueByModifier,
); // query params: modifierId

router.get('/modifierSubValue', MenuController.fetchModifierSubValue); // query params: modifierId,modiffierValueId
router.get(
  '/productsByCategoryId/:id',
  MenuController.fetchProductsByCategoryId,
); // query params: categoryId

router.get('/variantsByProductId/:id', MenuController.fetchVariantsByProductId); // query params: productId
router.get('/productVariantsOptions', MenuController.allOptions); // query params: variantId, productId, orderSourceId

router.get(
  '/productsByCategoryOrderSourceItems',
  MenuController.ProductsByCategoryOrderSourceItems,
); // query params: categoryId, productId, orderSourceId

router.get('/dealsProductsByCategory', MenuController.DealsProductsByCategory);
// query params: categoryId,

router.get(
  '/getSeedingDataForModifiers',
  MenuController.getSeedingDataForModifiers,
);
router.post(
  '/rightModifiersFromSelection',
  MenuController.getRightModifiersFromSelection,
);

router.post('/productsWithVariants', MenuController.fetchProductsWithVariants);
router.post(
  '/uniqueIdsWithOrderContext',
  MenuController.fetchByUniqueIdsAndOrder,
);
router.get('/productByName/:name', MenuController.fetchProductByName);
router.get('/getAllProductsForSlice', MenuController.getAllProductsForSlice);
router.get('/getAllProductsWithModifiers', MenuController.getAllProductsWithModifiers);

router.get('/modifiers', MenuController.getModifiers);

export default router;
