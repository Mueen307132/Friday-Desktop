const KitchenPrinterEntityCreation = `CREATE TABLE IF NOT EXISTS KitchenPrinter
( id INTEGER PRIMARY KEY,
  name TEXT,
  description TEXT,
  printerName TEXT,
  printerDisplayName TEXT,
  printerStatus INTEGER,
  isDefault INTEGER);
`;

export default KitchenPrinterEntityCreation;
