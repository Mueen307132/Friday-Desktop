const LoyaltyPointEntityCreation = `CREATE TABLE IF NOT EXISTS LoyaltyPoint
    ( id INTEGER PRIMARY KEY,
      earnBy TEXT,
      earnByName TEXT,
      minimumPurchase TEXT,
      includeTax TEXT,
      pointsEarned TEXT,
      categoryId INTEGER,
      categoryName TEXT,
      productId INTEGER,
      isActive BOOLEAN,
      productName);
  `;

export default LoyaltyPointEntityCreation;
