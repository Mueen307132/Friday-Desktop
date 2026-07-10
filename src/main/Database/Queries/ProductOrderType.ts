const ProductOrderTypeEntityCreation = `CREATE TABLE IF NOT EXISTS ProductOrderType
    ( id INTEGER PRIMARY KEY,
      salePrice INTEGER,
      orderType INTEGER,
      variantId INTEGER,
      productId INTEGER NOT NULL,
      FOREIGN KEY (productId) REFERENCES Products(id) ON DELETE CASCADE);
  `;

export default ProductOrderTypeEntityCreation;
