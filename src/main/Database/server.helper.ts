import { ORDER_TAX_ENTITY } from 'utils/types';

export const InsertQueryCreator = (
  tableName: string,
  data:
    | {
        [key: string]: string | number;
      }
    | any,
) => {
  const keys = Object.keys(data).join(',');
  const values = Object.values(data)
    .map((val) => `'${val}'`)
    .join(',');
  return `INSERT INTO ${tableName} (${keys}) VALUES (${values});`;
};

export const InsertQueryCreatorWithParams = (
  tableName: string,
  data:
    | {
        [key: string]: string | number;
      }
    | any,
) => {
  const keys = Object.keys(data).join(',');
  const values = Object.values(data)
    .map(() => `?`)
    .join(',');
  return `INSERT INTO ${tableName} (${keys}) VALUES (${values});`;
};

export const TaxMapper = (taxes: ORDER_TAX_ENTITY[]) => {
  return taxes.map((rawTax) => {
    return {
      ruleId: rawTax?.ruleId,
      ruleName: rawTax?.ruleName,
      ruleDetailId: rawTax?.ruleDetailId,
      startDate: rawTax?.startDate,
      endDate: rawTax.endDate,
      ruleDetailCode: rawTax?.ruleDetailCode,
      ruleDetailName: rawTax?.ruleDetailName,
      ruleDetailTaxPercentage: rawTax.ruleDetailTaxPercentage,
      taxId: rawTax?.taxId,
      taxName: rawTax?.taxName,
      taxPercentage: rawTax?.taxPercentage,
      criteria: rawTax?.criteria,
      rule: rawTax?.rule,
      applicableTaxPercentage: rawTax?.applicableTaxPercentage ?? 0,
      applicableTaxValue: rawTax?.applicableTaxValue ?? 0,
      taxApply: rawTax?.taxApply,
      taxValue: rawTax?.taxValue,
    };
  });
};

export function getRandomNumberBasedOnTime() {
  // Generate a random number between 100,000 (inclusive) and 1,000,000 (exclusive)
  const min = 100000;
  const max = 1000000;
  const random6DigitNumber = Math.floor(Math.random() * (max - min) + min);
  return random6DigitNumber;
}
