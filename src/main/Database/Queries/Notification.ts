const NotificationEntityCreation = `CREATE TABLE IF NOT EXISTS Notifications
      ( id INTEGER PRIMARY KEY AUTOINCREMENT,
        tenantId TEXT,
        storeId INTEGER,
        isRead INTEGER,
        object TEXT,
        correlationId TEXT,
        connectionId TEXT,
        event TEXT
      );
    `;
export default NotificationEntityCreation;
