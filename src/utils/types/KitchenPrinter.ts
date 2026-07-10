export type KITCHEN_PRINTER_CATEGORY = {
  categoryId: number;
  id: number;
  categoryName: string;
  kitchenPrinterId: number;
};

export type KITCHEN_PRINTER = {
  id: number;
  name: string;
  description: string;
  categories: KITCHEN_PRINTER_CATEGORY[];
  printerName?: string;
  printerDisplayName?: string;
  printerStatus?: number;
  isDefault?: 0 | 1;
};
