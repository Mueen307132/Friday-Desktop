const LoyaltyPromotionEntityCreation = `CREATE TABLE IF NOT EXISTS LoyaltyPromotion
    ( 
      id INTEGER PRIMARY KEY,
      name TEXT,
      promotionType INTEGER,
      minimumSpend REAL,
      redemptionLimit INTEGER,
      promotionStatus INTEGER,
      multiplierValue REAL,
      additionalPointsValue REAL,
      startDate TEXT,
      endDate TEXT,
      startTime TEXT,
      endTime TEXT,
      isSaturdayOn BOOLEAN,
      isSundayOn BOOLEAN,
      isMondayOn BOOLEAN,
      isTuesdayOn BOOLEAN,
      isWednesdayOn BOOLEAN,
      isThursdayOn BOOLEAN,
      isFridayOn BOOLEAN,
      isActive BOOLEAN
    );
  `;

export default LoyaltyPromotionEntityCreation;
