const OrderProductVariantEntityCreation = `CREATE TABLE IF NOT EXISTS OrderProductVariant
    ( id INTEGER PRIMARY KEY AUTOINCREMENT,
      variantId INTEGER NOT NULL,
      variantName TEXT,
      selection TEXT,
      orderId INTEGER NOT NULL,
      productId INTEGER NOT NULL,
      FOREIGN KEY (productId) REFERENCES OrderProducts(id) ON DELETE CASCADE,
      FOREIGN KEY (orderId) REFERENCES Orders(id) ON DELETE CASCADE
    );
  `;

export default OrderProductVariantEntityCreation;
