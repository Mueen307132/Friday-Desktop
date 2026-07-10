const DealProductEntityCreation = `CREATE TABLE IF NOT EXISTS DealProduct
    ( id INTEGER PRIMARY KEY AUTOINCREMENT,
      productId INTEGER,
      quantity INTEGER,
      dealId INTEGER,
      salePrice INTEGER,
      variantId INTEGER,
      requiredQuantity INTEGER,
      optionKey INTEGER,
      optionLabel TEXT,
      FOREIGN KEY (dealId) REFERENCES Deal(id) ON DELETE CASCADE);
  `;

export default DealProductEntityCreation;
