const ItemGroupEntityCreation = `CREATE TABLE IF NOT EXISTS ItemGroups (
  id INTEGER PRIMARY KEY,
  name TEXT,
  position INTEGER,
  description TEXT );
`;

export default ItemGroupEntityCreation;
