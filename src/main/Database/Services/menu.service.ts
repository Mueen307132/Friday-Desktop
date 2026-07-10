/* eslint-disable no-await-in-loop */
/* eslint-disable no-restricted-syntax */
import {
  CATEGORY,
  ITEM_GROUP,
  MODIFIER,
  MODIFIER_VALUES,
  PRODUCT,
  VARIANT,
  VARIANT_VALUE,
} from '../../../utils/types';
import {
  truncateAndBulkInsert,
  truncateTables,
} from '../Generics/GenericService';
import { sqLiteClient } from '..';
import { INSERT_MENU, INSET_PRODUCTS, SQLiteDatabase } from '../types';
import InsertInTransaction from '../Generics';
// import { getValidProductDiscount } from './discount.service';

const MENU_TABLES = [
  'ModifierSubValues',
  'ModifierValues',
  'Modifiers',
  'Products',
  'ProductDiscounts',
  'Categories',
  'ItemGroups',
  'Notifications',
  'OrderLevelDiscounts',
];
const chunkArray = <T>(arr: any[], size: number): T[][] => {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
};

const LARGE_TABLES: Record<string, number> = {
  ModifierValues: 50000, // batch size
};

export const insertMenu = async (menu: INSERT_MENU): Promise<any> => {
  const db = sqLiteClient.dB as SQLiteDatabase;

  try {
    // Clear tables first
    await db.exec(`DELETE FROM ItemGroups; VACUUM;`);
    await db.exec(`DELETE FROM ProductModifiers; VACUUM;`);
    await db.run('BEGIN TRANSACTION');

    for (const table of Object.keys(menu)) {
      const values = menu[table as keyof INSERT_MENU];

      if (!values?.length) continue;

      for (const value of values) {
        await InsertInTransaction(db, value, table);
      }
      console.log(`${values.length} rows inserted in TABLE: ${table}`);
    }

    await db.run('COMMIT');
    console.log('Transaction committed successfully.');
    return true;
  } catch (ex) {
    try {
      await db.run('ROLLBACK');
    } catch {}
    throw new Error(`SQLiteClient: ${ex}`);
  }
};

export const insertProductsWithVariants = async (
  menu: INSET_PRODUCTS,
  options?: { clearFirst?: boolean },
): Promise<any> => {
  const db = sqLiteClient.dB as SQLiteDatabase;
  const clearFirst = options?.clearFirst !== false;

  try {
    if (clearFirst) {
      await db.exec(`DELETE FROM ProductModifiers;`);
      await db.exec(`DELETE FROM ModifierValues;`);
      await db.exec(`DELETE FROM Modifiers;`);
      await db.exec(`DELETE FROM Products; VACUUM;`);
    }

    await db.run('BEGIN TRANSACTION');

    for (const table of Object.keys(menu)) {
      try {
        const values = menu[table as keyof INSET_PRODUCTS];
        if (values.length > 0) {
          const chunkSize = LARGE_TABLES[table];

          // 🔥 LARGE TABLE → chunk insert
          if (chunkSize) {
            const chunks = chunkArray(values, chunkSize);

            for (let i = 0; i < chunks.length; i++) {
              const chunk = chunks[i];

              for (const value of chunk) {
                await InsertInTransaction(db, value, table);
              }

              console.log(
                `Inserted ${Math.min(
                  (i + 1) * chunkSize,
                  values.length,
                )} / ${values.length} rows into ${table}`,
              );
            }
          }
          // ⚡ SMALL TABLE → normal insert
          else {
            for (const value of values) {
              await InsertInTransaction(db, value, table);
            }

            console.log(`${values.length} rows inserted in TABLE: ${table}`);
          }
        }
      } catch (error) {
        console.error(`Error inserting into table ${table}:`, error);
        throw error; // Throw to trigger a rollback
      }
    }

    await db.run('COMMIT');
    console.log('Transaction committed successfully.');
    return true;
  } catch (ex) {
    try {
      await db.run('ROLLBACK');
    } catch {}
    throw new Error(`SQLiteClient: ${ex}`);
  }
};

export const insertDiscounts = async (menu: INSERT_MENU): Promise<any> => {
  const db = sqLiteClient.dB as SQLiteDatabase;

  try {
    try {
      await db.exec(`DELETE FROM ProductDiscounts; VACUUM;`);
      console.log('ProductDiscounts table cleared.');
    } catch (error) {
      console.error('Error clearing Product Discounts:', error);
    }

    try {
      await db.exec(`DELETE FROM OrderLevelDiscounts; VACUUM;`);
      console.log('OrderLevelDiscounts table cleared.');
    } catch (error) {
      console.error('Error clearing OrderLevelDiscounts table:', error);
    }

    try {
      await db.exec(`DELETE FROM POSLimitDiscounts; VACUUM;`);
      console.log('POSLimitDiscounts table cleared.');
    } catch (error) {
      console.error('Error clearing POSLimitDiscounts table:', error);
    }

    // Start transaction
    await db.run('BEGIN TRANSACTION');

    // Insert into tables in sequence
    for (const table of Object.keys(menu)) {
      try {
        const values = menu[table as keyof INSERT_MENU];
        if (values.length > 0) {
          for (const value of values) {
            await InsertInTransaction(db, value, table);
          }
          console.log(`${values.length} rows inserted in TABLE: ${table}`);
        }
      } catch (error) {
        console.error(`Error inserting into table ${table}:`, error);
        throw error;
      }
    }
    await db.run('COMMIT');
    console.log('Transaction committed successfully.');
    return true;
  } catch (ex) {
    // Rollback transaction in case of any error
    try {
      await db.run('ROLLBACK');
      console.error('Transaction rolled back due to an error:', ex);
    } catch (rollbackError) {
      console.error('Error during rollback:', rollbackError);
    }
    throw new Error(`SQLiteClient: ${ex}`);
  }
};

export const insertDeals = async (menu: INSERT_MENU): Promise<any> => {
  const db = sqLiteClient.dB as SQLiteDatabase;

  try {
    try {
      await db.exec(`DELETE FROM DealProduct; VACUUM;`);
    } catch (error) {
      console.error('Error clearing DealProduct table:', error);
    }

    try {
      await db.exec(`DELETE FROM Deal; VACUUM;`);
    } catch (error) {
      console.error('Error clearing Deal table:', error);
    }

    await db.run('BEGIN TRANSACTION');

    for (const table of Object.keys(menu)) {
      try {
        const values = menu[table as keyof INSERT_MENU];
        if (values.length > 0) {
          for (const value of values) {
            await InsertInTransaction(db, value, table);
          }
          console.log(`${values.length} rows inserted in TABLE: ${table}`);
        }
      } catch (error) {
        console.error(`Error inserting into table ${table}:`, error);
        throw error;
      }
    }

    await db.run('COMMIT');
    console.log('Transaction committed successfully.');
    return true;
  } catch (ex) {
    try {
      await db.run('ROLLBACK');
      console.error('Transaction rolled back due to an error:', ex);
    } catch (rollbackError) {
      console.error('Error during rollback:', rollbackError);
    }
    throw new Error(`SQLiteClient: ${ex}`);
  }
};

export const insertItemGroups = async (items: ITEM_GROUP[]) => {
  await truncateAndBulkInsert(items, 'ItemGroups');
};

export const insertCategories = async (items: CATEGORY[]) => {
  await truncateAndBulkInsert(items, 'Categories');
};

export const insertProducts = async (items: PRODUCT[]) => {
  await truncateAndBulkInsert(items, 'Products');
};

export const insertVariants = async (items: VARIANT[]) => {
  await truncateAndBulkInsert(items, 'ProductVariants');
};

export const insertVariantsValues = async (items: VARIANT_VALUE[]) => {
  await truncateAndBulkInsert(items, 'ProductVariantsValues');
};

export const insertModifier = async (items: MODIFIER[]) => {
  await truncateAndBulkInsert(items, 'Modifiers');
};

export const insertModifierValue = async (items: MODIFIER_VALUES[]) => {
  await truncateAndBulkInsert(items, 'ModifierValues');
};

/** Clear and insert only Modifiers + ModifierValues (used after getModifiers API). */
export const insertModifiersOnly = async (menu: {
  Modifiers: MODIFIER[];
  ModifierValues: MODIFIER_VALUES[];
}): Promise<any> => {
  const db = sqLiteClient.dB as SQLiteDatabase;
  try {
    await db.exec(`DELETE FROM ModifierValues;`);
    await db.exec(`DELETE FROM Modifiers; VACUUM;`);
    await db.run('BEGIN TRANSACTION');
    for (const row of menu.Modifiers || []) {
      await InsertInTransaction(db, row, 'Modifiers');
    }
    for (const row of menu.ModifierValues || []) {
      await InsertInTransaction(db, row, 'ModifierValues');
    }
    await db.run('COMMIT');
    return true;
  } catch (ex) {
    try {
      await db.run('ROLLBACK');
    } catch {}
    throw new Error(`SQLiteClient: ${ex}`);
  }
};

/** Clear and insert only VariantOptions + VariantOptionValues (used after getProductOptions API). */
export const insertVariantOptionsOnly = async (payload: {
  VariantOptions: { id: number; name?: string; description?: string }[];
  VariantOptionValues: {
    id: number;
    name?: string;
    productOptionId: number;
  }[];
}): Promise<any> => {
  const db = sqLiteClient.dB as SQLiteDatabase;
  try {
    await db.exec(`DELETE FROM VariantOptionValues;`);
    await db.exec(`DELETE FROM VariantOptions; VACUUM;`);
    await db.run('BEGIN TRANSACTION');
    for (const row of payload.VariantOptions || []) {
      await InsertInTransaction(db, row, 'VariantOptions');
    }
    for (const row of payload.VariantOptionValues || []) {
      await InsertInTransaction(db, row, 'VariantOptionValues');
    }
    await db.run('COMMIT');
    return true;
  } catch (ex) {
    try {
      await db.run('ROLLBACK');
    } catch {}
    throw new Error(`SQLiteClient: ${ex}`);
  }
};

export const fetchItemGroupsQuery = (): string => {
  return 'Select * from ItemGroups';
};

export const fetchCategoryQuery = (itemGroup: number): string => {
  return `Select * from Categories where ItemGroupId=${itemGroup}`;
};

export const fetchModifierByProduct = (product: number): string => {
  return `SELECT * FROM Modifiers WHERE productId=${product} AND variantId=0`;
};

export const fetchModifierByVaraint = (
  product: number,
  variant: number,
): string => {
  return `SELECT * FROM Modifiers WHERE productId=${product} AND variantId=${variant}`;
};

export const fetchModifierValueByModifier = (modifierId: number): string => {
  return `SELECT * FROM ModifierValues WHERE modifierId=${modifierId} AND parentId=0`;
};

export const fetchModifierSubValue = (
  modifierId: number,
  modifierValue: number,
): string => {
  return `SELECT * FROM ModifierValues WHERE modifierId=${modifierId} AND parentId=${modifierValue}`;
};

export const truncateMenu = async () => {
  await truncateTables(MENU_TABLES);
};

export const fetchDealsQuery = (): string => {
  return `Select * from Deal`;
};
export const emptyTables = async () => {
  const tables = [
    'ItemGroups',
    'Employees',
    'KitchenPrinter',
    'Notifications',
    'OrderLevelDiscounts',
    'POSLimitDiscounts',
    'Orders',
    'Deal',
  ];
  try {
    const db = sqLiteClient.dB as SQLiteDatabase;

    // Delete from tables in sequence
    for (const table of tables) {
      await db?.exec(`DELETE FROM ${table}; VACUUM;`);
    }

    await db.run('BEGIN TRANSACTION');

    // Insert into tables in sequence

    // Commit Transaction
    await db.run('COMMIT');
    return true;
  } catch (ex) {
    throw new Error(`SQLiteClient: ${ex}`);
  }
};
