const LoyaltyTierEntityCreation = `CREATE TABLE IF NOT EXISTS LoyaltyTier
    ( id INTEGER PRIMARY KEY,
      loyaltySettingsId INTEGER,
      name TEXT,
      color INTEGER,
      colorName TEXT,
      colorDescription TEXT,
      minimumPoints INTEGER,
      benefitType INTEGER,
      benefitTypeName TEXT,
      benefitTypeDescription TEXT,
      multiplierAmount REAL,
      isActive BOOLEAN DEFAULT 1,
      otherBenefits TEXT
    );
  `;

export default LoyaltyTierEntityCreation;
