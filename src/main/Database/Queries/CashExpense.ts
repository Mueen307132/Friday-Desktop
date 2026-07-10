const CashExpensesEntityCreation = `CREATE TABLE IF NOT EXISTS CashExpenses
    ( id INTEGER PRIMARY KEY,
      name TEXT,
      description TEXT,
      value TEXT,
      date TEXT);
  `;

export default CashExpensesEntityCreation;
