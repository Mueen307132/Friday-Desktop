export const APPLICABLE = {
  RATE: 1,
  VALUE: 2,
  BOTH: 3,
};

export const PAYMENT_METHOD_TYPE = {
  CASH: 1,
  DIGITAL: 2,
};

export type PAYMENT_METHOD = {
  id: number;
  name: string;
  description: string;
  type: number;
  chargeApplicable: boolean;
  charges: {
    rate: number;
    value: number;
    applyForm: (typeof APPLICABLE)[keyof typeof APPLICABLE];
  };
  taxApplicable: boolean;
  tax: {
    id: number;
    name: string;
    rate: number;
    value: number;
    applyForm: (typeof APPLICABLE)[keyof typeof APPLICABLE];
  };
  default: boolean;
};
