const LoyaltyRewardsEntityCreation = `CREATE TABLE IF NOT EXISTS LoyaltyReward
    ( id INTEGER PRIMARY KEY,
      rewardType INTEGER,
      rewardTypeName TEXT,
      rewardValue REAL,
      discount REAL,
      maximumDiscount REAL,
      rewardName TEXT,
      productId INTEGER,
      productName TEXT,
      categoryId INTEGER,
      categoryName TEXT,
      isActive BOOLEAN,
      discountNature INTEGER
    );
  `;

export default LoyaltyRewardsEntityCreation;
