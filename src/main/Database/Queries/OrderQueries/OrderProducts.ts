const OrderProductsEntityCreation = `CREATE TABLE IF NOT EXISTS OrderProducts
    ( id INTEGER PRIMARY KEY AUTOINCREMENT,
      categoryId INTEGER NOT NULL,
      categoryName TEXT,
      itemGroupId INTEGER NOT NULL,
      itemGroupName TEXT,
      discount REAL,
      discountedPrice REAL,
      productId INTEGER NOT NULL,
      productName TEXT,
      productType INTEGER,
      notes TEXT,
      tax REAL,
      taxId INTEGER,
      isRefunded INTEGER,
      price REAL,
      quantity INTEGER,
      orderId INTEGER NOT NULL,
      dealId INTEGER,
      dealName TEXT,
      dealProdOptionKey TEXT,
      internalId TEXT,
      dealInternalId TEXT,
      remainingQuantity INTEGER,
      refundedProdId INTEGER,
      customQty INTEGER,
      unitOfMeasure TEXT,
      FOREIGN KEY (orderId) REFERENCES Orders(id) ON DELETE CASCADE
    );
  `;

export default OrderProductsEntityCreation;
