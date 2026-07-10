/**
 * Standalone Modifiers table – modifier definitions only (sent separately in API).
 * No productId/variantId; links to products/variants are in ProductModifiers.
 */
const ModifierEntityCreation = `CREATE TABLE IF NOT EXISTS Modifiers (
  id INTEGER PRIMARY KEY,
  name TEXT,
  description TEXT
);
`;

export default ModifierEntityCreation;
