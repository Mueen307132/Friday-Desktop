const OrderProductModifierValuesEntityCreation = `CREATE TABLE IF NOT EXISTS OrderProductModifierValues
    ( id INTEGER PRIMARY KEY AUTOINCREMENT,
      isNestedValue INTEGER,
      modifierValueId INTEGER NOT NULL,
      modifierValueName TEXT,
      modifierId INTEGER,
      price REAL,
      quantity INTEGER,
      tax INTEGER,
      parentId INTEGER,
      FOREIGN KEY (modifierId) REFERENCES OrderProductModifiers(id) ON DELETE CASCADE
    );
  `;

export default OrderProductModifierValuesEntityCreation;
