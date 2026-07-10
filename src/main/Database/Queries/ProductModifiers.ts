const ProductModifierEntityCreation = `
CREATE TABLE IF NOT EXISTS ProductModifiers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  productId INTEGER NOT NULL,
  variantId INTEGER,
  modifierValueIds TEXT,
  compulsoryModifiers TEXT
);
`;

export default ProductModifierEntityCreation;
