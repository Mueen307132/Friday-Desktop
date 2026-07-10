const CategoryEntityCreation = `CREATE TABLE IF NOT EXISTS Categories
( id INTEGER PRIMARY KEY,
  categoryCode TEXT,
  name TEXT,
  description TEXT,
  position INTEGER,
  itemGroupId INTEGER NOT NULL,
  imgURL TEXT,
  FOREIGN KEY (itemGroupId) REFERENCES ItemGroups(id) ON DELETE CASCADE );
`;

export default CategoryEntityCreation;
