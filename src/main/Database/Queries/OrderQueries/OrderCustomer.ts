const OrderCustomerEntityCreation = `CREATE TABLE IF NOT EXISTS OrderCustomer
    ( id INTEGER PRIMARY KEY AUTOINCREMENT,
      firstName TEXT,
      lastName TEXT,
      email TEXT,
      phoneNumber TEXT,
      address TEXT,
      recordId TEXT,
      orderId INTEGER NOT NULL,
      customerId INTEGER,
      FOREIGN KEY (orderId) REFERENCES Orders(id) ON DELETE CASCADE
      );
  `;

export default OrderCustomerEntityCreation;
