import { STRINGS } from 'utils/language/en';
import { ORDER_TYPE } from 'utils/types';

export const getUniqueId = (modifiers: any) => {
  if (!modifiers || !Array.isArray(modifiers)) return [];

  // First, sort modifiers by their ID
  const sortedModifiers = [...modifiers].sort((a, b) => {
    const idA = a.id || a.modifierId;
    const idB = b.id || b.modifierId;
    return idA - idB;
  });

  const uniqueIDs = sortedModifiers.map((modifier: any) => {
    // Sort values by ID as well
    const sortedValues =
      modifier.modifersValues?.length > 0
        ? [...modifier.modifersValues].sort((x, y) => x.id - y.id)
        : [];

    const uniqueValues =
      sortedValues.length > 0
        ? sortedValues.map((test: { id: number }) => test.id)
        : ['undefined'];

    return `${uniqueValues.join('')}`;
  });

  return uniqueIDs;
};

export const orderTypeValue = {
  [ORDER_TYPE.Collection]: STRINGS.takeaway,
  [ORDER_TYPE.Delivery]: STRINGS.delivery,
};
