const VariantOptionValueEntityCreation = `CREATE TABLE IF NOT EXISTS VariantOptionValues
    ( id INTEGER PRIMARY KEY,
      name TEXT,
      productOptionId INTEGER NOT NULL,
      FOREIGN KEY (productOptionId) REFERENCES VariantOptions(id) ON DELETE CASCADE
     );
  `;

export default VariantOptionValueEntityCreation;
