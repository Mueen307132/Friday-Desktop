const OrderLoyaltyDiscountsEntityCreation = `CREATE TABLE IF NOT EXISTS OrderLoyaltyDiscounts
    ( id INTEGER PRIMARY KEY AUTOINCREMENT,
      _uid REAL,
      loyaltySettingsId INTEGER,
      discountNature INTEGER,
      discountName TEXT,
      natureValue REAL,
      rewardType INTEGER,
      discountType INTEGER,
      maxAllowedValue REAL,
      maxAllowedTax REAL,
      rewardValue REAL,
      productIds TEXT,
      categoryIds INTEGER,
      orderId INTEGER,
      FOREIGN KEY (orderId) REFERENCES Orders(id) ON DELETE CASCADE
    );
  `;

export default OrderLoyaltyDiscountsEntityCreation;
