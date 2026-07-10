const OrderLevelDiscountEntityCreation = `CREATE TABLE IF NOT EXISTS OrderLevelDiscounts
    ( id INTEGER PRIMARY KEY AUTOINCREMENT,
      discountId INTEGER,
      discountCode TEXT,
      name TEXT,
      discountNature INTEGER,
      upperLimit INTEGER,
      lowerLimit INTEGER,
      type INTEGER,
      natureValue REAL,
      startDate TEXT,
      endDate TEXT,
      startTime TEXT,
      endTime TEXT,
      weekday INTEGER);
  `;

export default OrderLevelDiscountEntityCreation;
