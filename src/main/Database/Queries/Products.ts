const ProductEntityCreation = `CREATE TABLE IF NOT EXISTS Products
    ( id INTEGER PRIMARY KEY,
      code TEXT,
      name TEXT,
      description TEXT,
      categoryId INTEGER NOT NULL,
      itemGroupId INTEGER NOT NULL,
      salePrice NUMERIC(18,2),
      hasVariants BOOLEAN,
      hasModifiers BOOLEAN,
      position INTEGER,
      preparationTime INTEGER,
      taxId INTEGER NOT NULL,
      isOpenPriceProduct BOOLEAN DEFAULT FALSE,
      unitOfMeasure TEXT,
      imgURL TEXT,
      kitchenPrinterCategoryId INTEGER,
      discountApplicable BOOLEAN DEFAULT TRUE,
      FOREIGN KEY (categoryId) REFERENCES Categories(id) ON DELETE CASCADE,
      FOREIGN KEY (itemGroupId) REFERENCES ItemGroups(id) );
  `;
export default ProductEntityCreation;
