const ProductOrderSoruceEntityCreation = `CREATE TABLE IF NOT EXISTS ProductOrderSoruce
    ( id INTEGER PRIMARY KEY,
      salePrice INTEGER,
      name TEXT,
      orderSourceId INTEGER,
      variantId INTEGER,
      productId INTEGER NOT NULL,
      FOREIGN KEY (productId) REFERENCES Products(id) ON DELETE CASCADE);
  `;

export default ProductOrderSoruceEntityCreation;
