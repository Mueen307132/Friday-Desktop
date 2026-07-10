const ProductVariantsValuesEntityCreation = `CREATE TABLE IF NOT EXISTS ProductVariantsValues
    ( id INTEGER PRIMARY KEY,
      optionId INTERGER NOT NULL,
      optionValueId INTEGER NOT NULL,
      variantId INTERGER NOT NULL);
  `;
export default ProductVariantsValuesEntityCreation;
