const DealEntityCreation = `CREATE TABLE IF NOT EXISTS Deal
    ( id INTEGER PRIMARY KEY,
      name TEXT,
      startDate TEXT,
      endDate TEXT,
      startTime TEXT,
      endTime TEXT,
      weekday TEXT);
  `;

export default DealEntityCreation;
