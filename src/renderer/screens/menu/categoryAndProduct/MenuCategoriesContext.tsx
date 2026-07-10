import { createContext, useContext } from 'react';

export type MenuCategoriesContextValue = {
  allCategories: any[];
  /** Sorted item groups, each with a `categories: any[]` array. */
  itemGroups: any[];
};

const MenuCategoriesContext = createContext<MenuCategoriesContextValue>({
  allCategories: [],
  itemGroups: [],
});

export const MenuCategoriesProvider = MenuCategoriesContext.Provider;

export function useMenuCategories() {
  return useContext(MenuCategoriesContext);
}
