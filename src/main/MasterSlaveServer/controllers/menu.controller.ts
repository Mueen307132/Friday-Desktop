import { Request, Response, NextFunction } from 'express';
import MenuService from '../services/menu.service'; // Ensure the correct path

import executeFetchCommand from '../services/servicesHelper';
import {
  fetchAllVariants,
  getVariantsValues,
} from '../services/variants.service';

const segregateDataByVariantName = (variants: any[]) => {
  const segregatedData: Record<string, any[][]> = {};

  variants.forEach((variant) => {
    variant.variantValues?.forEach((variantValue: any) => {
      const optionName = variantValue.variantName;
      const originalValue = variantValue.originalValueId;

      if (!segregatedData[optionName]) {
        segregatedData[optionName] = [[]];
      }

      if (
        !segregatedData[optionName][0].some(
          ({ originalValueId }: any) => originalValueId === originalValue,
        )
      ) {
        segregatedData[optionName][0].push({ ...variantValue });
      }
    });
  });

  return Object.entries(segregatedData).map(([key, value]) => ({
    title: key,
    data: value,
  }));
};

class MenuController {
  static async fetchItemGroups(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const itemGroups = await MenuService.fetchItemGroups();
      return res.json(itemGroups);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async fetchDealsQuery(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const deals = await MenuService.fetchDealsQuery();
      const withDefaultPrice = await Promise.all(
        (deals || []).map(async (deal: any) => {
          const dealId = Number(deal?.id);
          if (!dealId) return deal;
          const rows = await MenuService.fetchDealProductsByDealId(dealId);
          const defaultDealPrice =
            MenuService.computeDealDefaultPriceByOptionKey(rows);
          return {
            ...deal?.toJSON?.(),
            ...deal,
            defaultDealPrice,
          };
        }),
      );
      return res.json(withDefaultPrice);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async fetchDealsData(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { dealId = 0, productId = 0, variantId } = req.query || {};
      const fetchDealsQuery =
        await MenuService.fetchDealsDataProductVariantDeal({
          dealId,
          productId,
          variantId,
        } as any);
      const dealIdNum = Number(dealId);
      if (
        Array.isArray(fetchDealsQuery) &&
        fetchDealsQuery.length > 0 &&
        dealIdNum > 0
      ) {
        const dpRows = await MenuService.fetchDealProductsByDealId(dealIdNum);
        const dealSalePriceTotal = MenuService.computeDealSalePriceSum(dpRows);
        (fetchDealsQuery as any)[0] = {
          ...(fetchDealsQuery as any)[0],
          dealSalePriceTotal,
        };
      }
      return res.json(fetchDealsQuery);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async productById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { productId = 0 } = req.query || {};
      const productById = await MenuService.ProductById({
        productId,
      } as any);
      return res.json(productById);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async fetchCategory(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const category = await MenuService.fetchCategory(req.params.id);
      return res.json(category);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async fetchModifierByProduct(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const ModifierByProduct = await MenuService.fetchModifierByProduct(
        req.params.id,
      );
      return res.json(ModifierByProduct);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async fetchModifierByVariant(
    req: Request,
    res: Response,
  ): Promise<Response> {
    try {
      const { productId, variantId } = req?.query || {};
      const ModifierByVariant = await MenuService.fetchModifierByVariant(
        Number(productId),
        Number(variantId),
      );
      return res.json(ModifierByVariant);
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async fetchModifierValueByModifier(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    const { modifierId } = req?.query || {};
    try {
      const ModifierValueByModifier =
        await MenuService.fetchModifierValueByModifier(Number(modifierId));

      return res.json(ModifierValueByModifier);
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async fetchModifierSubValue(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { modifierId, modifierValueId } = req?.query || {};
      const ModifierSubValue = await MenuService.fetchModifierSubValue(
        Number(modifierId),
        Number(modifierValueId),
      );
      console.log('');

      return res.json(ModifierSubValue);
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async fetchProductsByCategoryId(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const productsByCategory = await MenuService.ProductsByCategoryId(
        Number(req.params.id),
      );
      return res.json(productsByCategory);
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async fetchVariantsByProductId(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const variantsByProduct = await MenuService.VariantsByProductId(
        Number(req.params.id),
      );
      return res.json(variantsByProduct);
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async ProductVariantsOptions(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const variantsByProduct = await MenuService.ProductVariantsOptions(
        req.query,
      );
      return res.json(variantsByProduct);
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async ProductVariantsOptionsValues(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    const { productId = 0, orderSourceId = 0, variantId = 0 } = req.query;
    if (!productId) {
      throw new Error("'Product ID is required'");
    }

    try {
      let variants;

      // Build the query
      if (variantId) {
        variants = await executeFetchCommand({
          sql: 'SELECT * FROM ProductVariants WHERE id = ?',
          args: [Number(variantId ?? 0)],
          type: 'get',
        });
      } else if (orderSourceId === '0') {
        variants = await executeFetchCommand({
          sql: 'SELECT * FROM ProductVariants WHERE productId = ?',
          args: [Number(productId ?? 0)],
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
            CASE WHEN POS.salePrice IS NOT NULL THEN POS.salePrice ELSE P.salePrice END AS salePrice
          FROM ProductVariants P
          LEFT JOIN ProductOrderSoruce POS
            ON P.productId = POS.productId AND P.id = POS.variantId AND POS.orderSourceId = ?
          WHERE P.productId = ?
        `,
          args: [Number(orderSourceId), Number(productId ?? 0)],
          type: 'all',
        });
      }

      // Fetch variant values and segregate data
      const variantsWithValues = await Promise.all(
        variants?.map(async (variant: any) => {
          const variantValues = await getVariantsValues(variant.id);
          return { ...variant, variantValues };
        }),
      );

      const segregatedVariants = segregateDataByVariantName(variantsWithValues);

      return {
        data: variantsWithValues as any,
        variants: segregatedVariants,
        isSuccess: true,
      };
    } catch (error: any) {
      console.error('Error fetching variants:', error.message);
      return res.status(500).json({ error: error.message });
    }
  }

  static async allOptions(req: Request, res: Response, next: NextFunction) {
    try {
      const variantsByProduct = await fetchAllVariants(req.query as any);
      return res.json(variantsByProduct);
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  //

  static async ProductsByCategoryOrderSourceItems(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const ProductsByCategoryOrderSourceItem =
        await MenuService.fetchAllProductsData(req.query as any);
      return res.json(ProductsByCategoryOrderSourceItem);
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async DealsProductsByCategory(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const ProductsData = await MenuService.DealsProductsByCategory(
        req.query as any,
      );
      return res.json(ProductsData);
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
  static async getSeedingDataForModifiers(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { productId, variantId, compulsory } = req.query;
      const seedingData = await MenuService.getSeedingDataForModifiers({
        productId: Number(productId),
        variantId: variantId ? Number(variantId) : undefined,
        compulsory: compulsory === 'true' ? true : false,
      });
      return res.json(seedingData);
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async getRightModifiersFromSelection(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { productId, selectionNames } = req.body || {};
      const response = await MenuService.getRightModifiersFromSelection({
        productId: Number(productId),
        selectionNames: Array.isArray(selectionNames) ? selectionNames : [],
      });
      return res.json(response);
    } catch (error: any) {
      return res.status(500).json({
        status: false,
        message: error?.message || 'Something went wrong',
      });
    }
  }

  static async fetchProductsWithVariants(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { products } = req.body;

      if (!products || !Array.isArray(products)) {
        return res.status(400).json({
          status: false,
          message: 'Products array is required',
        });
      }

      const productsWithVariants =
        await MenuService.fetchProductsWithVariants(products);
      return res.json(productsWithVariants);
    } catch (error: any) {
      return res.status(500).json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async fetchByUniqueIdsAndOrder(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { uniqueIds, orderType, orderSource } = req.body || {};
      if (!uniqueIds || !Array.isArray(uniqueIds)) {
        return res.status(400).json({
          status: false,
          message: 'uniqueIds array is required',
        });
      }
      const result = await MenuService.fetchByUniqueIdsAndOrder({
        uniqueIds,
        orderType,
        orderSource,
      });
      return res.json(result);
    } catch (error: any) {
      return res.status(500).json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async fetchProductByName(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const { name = '' } = req.params || {};
      const productByName = await MenuService.fetchProductByName({
        name,
      } as any);
      return res.json(productByName);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async getAllProductsForSlice(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const allProducts = await MenuService.getAllProductsForSlice();
      return res.json(allProducts);
    } catch (error: any) {
      return res.status(500).json([]);
    }
  }

  static async getAllProductsWithModifiers(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const products = await MenuService.getAllProductsWithModifiers();
      return res.json(products);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async getModifiers(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const modifiers = await MenuService.getModifiers();
      return res.json(modifiers);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
}

export default MenuController;
