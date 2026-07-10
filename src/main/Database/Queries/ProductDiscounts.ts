const ProductDiscountEntityCreation = `CREATE TABLE IF NOT EXISTS ProductDiscounts
    ( id INTEGER PRIMARY KEY AUTOINCREMENT,
      discountId INTEGER,
      name TEXT,
      discountNature INTEGER,
      natureValue REAL,
      startDate TEXT,
      endDate TEXT,
      startTime TEXT,
      endTime TEXT,
      weekday INTEGER,
      productPrice INTEGER,
      variantId INTEGER,
      productId INTEGER NOT NULL,
      discountedPrice REAL,
      FOREIGN KEY (productId) REFERENCES Products(id) ON DELETE CASCADE);
  `;

export default ProductDiscountEntityCreation;
