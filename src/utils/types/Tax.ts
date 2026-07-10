export type TAX = {
  id: number;
  name: string;
  percentageRate: number;
  type: number;
  taxRates: {
    id: number;
    percentageRate: number;
  };
  taxRule: {
    id: number;
    name: string;
    startDate: string;
    endDate: string;
    taxRuleDetails: {
      id: number;
      code: string;
      taxId: number;
      taxName: string;
      order: number;
      criteria: number;
      rule: string;
      percentageRate: number;
    }[];
  } | null;
};
