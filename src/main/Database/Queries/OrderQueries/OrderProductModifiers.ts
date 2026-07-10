const OrderProductModifiersEntityCreation = `CREATE TABLE IF NOT EXISTS OrderProductModifiers
    ( id INTEGER PRIMARY KEY AUTOINCREMENT,
      modifierId INTEGER NOT NULL,
      modifierName TEXT,
      productId INTEGER NOT NULL,
      variantId INTERGER,
      FOREIGN KEY (productId) REFERENCES OrderProducts(id) ON DELETE CASCADE
    );
  `;
export default OrderProductModifiersEntityCreation;
