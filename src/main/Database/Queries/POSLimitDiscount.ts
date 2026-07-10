const POSLimitDiscountEntityCreation = `CREATE TABLE IF NOT EXISTS POSLimitDiscounts
    ( id INTEGER PRIMARY KEY AUTOINCREMENT,
      discountId INTEGER,
      name TEXT,
      percentageLimit INTEGER,
      valueLimit INTEGER,
      discountNature INTEGER,
      roleId TEXT,
      roleName TEXT,
      type INTEGER,
      natureValue REAL,
      startDate TEXT,
      endDate TEXT,
      startTime TEXT,
      endTime TEXT,
      weekday INTEGER);
  `;

export default POSLimitDiscountEntityCreation;
