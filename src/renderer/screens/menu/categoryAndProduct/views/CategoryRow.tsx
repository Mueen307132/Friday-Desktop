import React from 'react';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { setCategory } from '../../menu.slice';
import { useMenuCategories } from '../MenuCategoriesContext';
import { getCategoryColorTheme } from 'renderer/utils/categoryColorTheme';
import ItemBtn from 'renderer/components/ItemBtn';
import CardsCotnainer from '../component/CardsContainer';

function CategoryRow() {
  const dispatch = useAppDispatch();
  const selectedItemGroup = useAppSelector(
    (state) => state.menu.currentSelection.itemGroup,
  );
  const selectedCategory = useAppSelector(
    (state) => state.menu.currentSelection.category,
  );
  const { itemGroups } = useMenuCategories();

  const igId = selectedItemGroup?.id;

  if (igId == null || igId === 0) return null;

  const currentGroup = itemGroups.find((g: any) => g.id === igId);
  const categories: any[] = currentGroup?.categories ?? [];

  if (categories.length <2) return null;


  const groupTheme = getCategoryColorTheme(selectedItemGroup?.name ?? '');
  const labelColor = groupTheme.isDefault ? '#6B7280' : groupTheme.bg;

  return (
    <div className="shrink-0 bg-[#F3F4F6] border-b border-gray-200">
      {/* Section label: item group name */}
      <div className="flex items-center gap-3 px-4 pt-2 pb-1">
        <span
          className="text-[11px] font-bold tracking-[0.18em] uppercase select-none"
          style={{ color: labelColor }}
        >
          {selectedItemGroup?.name}
        </span>
        <div className="flex-1 h-px bg-gray-200" />
      </div>

      {/* Category tiles */}
      <div className="px-4 pb-2">
        <CardsCotnainer>
          {categories.map((cat: any) => {
            const theme = getCategoryColorTheme(cat.name);
            return (
              <div
                key={cat.id}
                className="min-w-0 h-full min-h-[88px] min-[1800px]:min-h-[118px]"
              >
                <ItemBtn
                  name={cat.name}
                  selected={selectedCategory?.id === cat.id}
                  categoryBg={theme.isDefault ? undefined : theme.bg}
                  categoryFg={theme.isDefault ? undefined : theme.fg}
                  autoHeight
                  onClick={() => {
                    dispatch(
                      setCategory({
                        id: cat.id,
                        name: cat.name,
                        itemGroupId: cat.itemGroupId,
                        itemGroupName: selectedItemGroup?.name ?? '',
                      } as any),
                    );
                  }}
                />
              </div>
            );
          })}
        </CardsCotnainer>
      </div>
    </div>
  );
}

export default CategoryRow;
