import { SQLiteDatabase } from '../../types';

const addProductsDiscountApplicableColumn = (dB: SQLiteDatabase): void => {
  dB.all(`PRAGMA table_info(Products)`, (err, rows) => {
    if (err) return;
    const hasColumn = (rows as { name?: string }[])?.some(
      (row) => row.name === 'discountApplicable',
    );
    if (!hasColumn) {
      dB.run(
        'ALTER TABLE Products ADD COLUMN discountApplicable BOOLEAN DEFAULT TRUE',
      );
    }
  });
};

export default addProductsDiscountApplicableColumn;
