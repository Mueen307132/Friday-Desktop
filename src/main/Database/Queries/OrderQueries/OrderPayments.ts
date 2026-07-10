const OrderPaymentsEntityCreation = `CREATE TABLE IF NOT EXISTS OrderPayments
    ( id INTEGER PRIMARY KEY,
      orderId INTEGER,
      totalAmount REAL,
      paymentMethodId INTEGER,
      paymentMethodName TEXT,
      paymentMethodType INTEGER,
      deliveryCharges REAL,
      subTotal REAL,
      tax REAL,
      discount REAL,
      changedAmount REAL,
      paidAmount REAL,
      isRefunded INTEGER,
      tips INTEGER,
      customDeliveryCharges INTEGER,
      FOREIGN KEY (orderId) REFERENCES Orders(id) ON DELETE CASCADE
    );
  `;

export default OrderPaymentsEntityCreation;
