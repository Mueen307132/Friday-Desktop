import {
  getValidProductDiscount,
  getValidOrderDiscount,
  getValidPOSLimitDiscount,
  getValidVariantDiscount,
  getValidVoucherDiscount,
} from '../../Database/Services/discount.service';

class DiscountService {
  static async getValidProductDiscount(productId: number) {
    try {
      const ValidProductDiscount = await getValidProductDiscount(productId);
      return ValidProductDiscount;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async getValidOrderDiscountCaller() {
    try {
      const validOrderDiscount = await getValidOrderDiscount();
      return validOrderDiscount;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async getValidPOSLimitDiscount(role: string) {
    try {
      const ValidPOSLimitDiscount = await getValidPOSLimitDiscount(role);
      return ValidPOSLimitDiscount;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async getValidVariantDiscount({
    productId,
    variantId,
  }: {
    productId: number;
    variantId: number;
  }) {
    try {
      const ValidVariantDiscount = await getValidVariantDiscount(
        productId,
        variantId,
      );
      return ValidVariantDiscount;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async getValidVoucherDiscount() {
    try {
      const validVoucherDiscount = await getValidVoucherDiscount();
      return validVoucherDiscount;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
}

export default DiscountService;
