const PromotionEntityCreation = `CREATE TABLE IF NOT EXISTS Promotion
    ( id INTEGER PRIMARY KEY,
      name TEXT,
      type TEXT,
      endDate TEXT,
      startTime TEXT,
      endTime TEXT,
      weekday TEXT,
      minimumSpend INTEGER,
      redemptionLimit INTEGER,
      multiplierValue INTEGER,
      additionalPointsValue INTEGER,
      salePrice INTEGER);
  `;

export default PromotionEntityCreation;
