const OrderProductTaxesEntityCreation = `CREATE TABLE IF NOT EXISTS OrderProductTaxes
    ( id INTEGER PRIMARY KEY AUTOINCREMENT,
      criteria INTEGER,
      code TEXT,
      endDate TEXT,
      taxId INTEGER,
      taxName TEXT,
      taxValue INTEGER,
      taxPercentage INTEGER,
      rule TEXT,
      ruleDetailCode TEXT,
      ruleDetailId INTEGER,
      ruleDetailName TEXT,
      ruleDetailTaxPercentage TEXT,
      ruleId INTEGER,
      ruleName TEXT,
      startDate TEXT,
      taxApply INTEGER,
      applicableTaxPercentage INTEGER,
      applicableTaxValue INTEGER,
      orderProductId INTEGER NOT NULL,
      orderId INTEGER NOT NULL,
      FOREIGN KEY (orderId) REFERENCES Orders(id) ON DELETE CASCADE,
      FOREIGN KEY (orderProductId) REFERENCES OrderProducts(id) ON DELETE CASCADE
    );
  `;

export default OrderProductTaxesEntityCreation;
