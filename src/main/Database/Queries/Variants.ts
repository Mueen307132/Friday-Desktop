const ProductVariantsEntityCreation = `CREATE TABLE IF NOT EXISTS ProductVariants
    ( id INTEGER PRIMARY KEY,
      name TEXT,
      salePrice NUMERIC(18,2),
      productId INTEGER NOT NULL,
      hasModifiers BOOLEAN,
      FOREIGN KEY (productId) REFERENCES Products(id) ON DELETE CASCADE );
  `;

export default ProductVariantsEntityCreation;
