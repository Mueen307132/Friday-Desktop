const CustomerEntityCreation = `CREATE TABLE IF NOT EXISTS Customers
    ( id INTEGER PRIMARY KEY,
      firstName TEXT,
      lastName TEXT,
      phoneNumber TEXT,
      secondaryPhoneNumber TEXT,
      email TEXT,
      isActive TEXT,
      isSynced INTEGER,
      customerSince TEXT,
      averageSpent TEXT,
      lastVisit TEXT,
      recordId TEXT,
      customerAddresses TEXT);
  `;

export default CustomerEntityCreation;
