import { useState } from 'react';
import Cart from 'renderer/screens/cart';
import ItemGroupView from '../views/ItemGroupView';
import CategoryRow from '../views/CategoryRow';
import { MenuCategoriesProvider } from '../MenuCategoriesContext';

type CartLayoutProps = {
  children: string | JSX.Element | JSX.Element[];
};

function MenuLayout({ children }: CartLayoutProps) {
  const [allCategories, setAllCategories] = useState<any[]>([]);
  const [itemGroups, setItemGroups] = useState<any[]>([]);

  return (
    <div className="flex h-full w-full min-h-[calc(100vh-120px)] flex-col">
      <div className="flex h-full min-h-0 w-full">
        {/* Left panel */}
        <div className="flex h-full min-h-0 w-[68%] min-w-0 flex-col xl:w-[72%]">
          <div className="relative flex h-full min-h-0 flex-1 flex-col">
            <MenuCategoriesProvider value={{ allCategories, itemGroups }}>
              <div className="flex h-full min-h-0 flex-col">
                <div className="shrink-0">
                  <ItemGroupView
                    onCategoriesLoaded={setAllCategories}
                    onItemGroupsLoaded={setItemGroups}
                  />
                </div>
                <CategoryRow />
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                  {children}
                </div>
              </div>
            </MenuCategoriesProvider>
          </div>
        </div>
        {/* Right panel — Cart */}
        <div className="relative z-[20] flex h-full min-h-0 w-[32%] min-w-[280px] flex-shrink-0 flex-col border-l-2 bg-white shadow-md xl:w-[28%]">
          <Cart />
        </div>
      </div>
    </div>
  );
}

export default MenuLayout;
