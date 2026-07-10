const OrderDiscountsEntityCreation = `CREATE TABLE IF NOT EXISTS OrderDiscounts
    ( id INTEGER PRIMARY KEY AUTOINCREMENT,
      discountName TEXT,
      natureValue REAL,
      discountId INTEGER,
      discountNature INTEGER,
      type INTEGER,
      discount REAL,
      orderId INTEGER,
      orderProductId INTEGER,
      FOREIGN KEY (orderId) REFERENCES Orders(id) ON DELETE CASCADE
    );
  `;

export default OrderDiscountsEntityCreation;
