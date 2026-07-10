const KitchenPrinterCategoryEntityCreation = `CREATE TABLE IF NOT EXISTS KitchenPrinterCategory
( id INTEGER PRIMARY KEY AUTOINCREMENT,
  categoryId INTEGER,
  categoryName TEXT,
  kitchenPrinterId INTEGER NOT NULL,
  FOREIGN KEY (kitchenPrinterId) REFERENCES KitchenPrinter(id) ON DELETE CASCADE);
`;

export default KitchenPrinterCategoryEntityCreation;
