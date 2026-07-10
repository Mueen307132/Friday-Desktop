/**
 * ModifierValues – values for each modifier (modifierId references Modifiers.id).
 * No productId/variantId; values belong to the modifier definition only.
 */
const ModifierValuesEntityCreation = `CREATE TABLE IF NOT EXISTS ModifierValues (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  modifierValueId INTEGER NOT NULL,
  modifierId INTEGER NOT NULL,
  name TEXT,
  salePrice NUMERIC(18,2) NOT NULL,
  hasSubValues BOOLEAN NOT NULL,
  parentId INTEGER,
  FOREIGN KEY (modifierId) REFERENCES Modifiers(id) ON DELETE CASCADE
);
`;

export default ModifierValuesEntityCreation;
