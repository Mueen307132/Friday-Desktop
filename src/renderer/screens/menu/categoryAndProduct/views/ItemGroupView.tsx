import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchItemGroupsQuery } from 'main/Database/Services/menu.service';
import { imageUrlConverter } from 'renderer/screens/parkOrders/unpark.helper';
import {
  menuMasterSlaveApi,
  useFetchDealsQuery,
  useFetchItemGroupsQuery,
} from 'renderer/hooks/masterSlaveHooksSlices/menu/menu.api';
import { prefetchCategoryImageUrls } from 'renderer/utils/categoryImageLoadCache';

import { SLICE_HUB_ID } from '../sliceCategoryHelpers';

import { setCategory, setItemGroup } from '../../menu.slice';

function ItemGroupView({
  onCategoriesLoaded,
  onItemGroupsLoaded,
}: {
  onCategoriesLoaded?: (categories: any[]) => void;
  onItemGroupsLoaded?: (itemGroups: any[]) => void;
}) {
  const dispatch = useAppDispatch();
  fetchItemGroupsQuery();

  const { data: itemGroup = [], isLoading } = useFetchItemGroupsQuery(
    {},
    { refetchOnMountOrArgChange: false },
  );

  const { data: dealsData = [], isLoading: dealsLoading } = useFetchDealsQuery(
    {},
    { refetchOnMountOrArgChange: false },
  );

  const selectedItemGroup = useAppSelector(
    (state) => state.menu.currentSelection.itemGroup,
  );

  /** Full item groups with their categories, used for auto-selection and click handler. */
  const [loadedItemGroups, setLoadedItemGroups] = useState<any[]>([]);

  /** Prevent re-running auto-select after the first load. */
  const autoSelectedRef = useRef(false);

  const sortedItemGroups = useMemo(() => {
    return [...itemGroup].sort(
      (a, b) => (a.position ?? 50) - (b.position ?? 50),
    );
  }, [itemGroup]);

  // Single fetch: loads categories for all item groups, exposes data upward and stores locally.
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const groups: any[] = [];
      const allCats: any[] = [];

      for (const group of sortedItemGroups) {
        try {
          const cats = await dispatch(
            menuMasterSlaveApi.endpoints.fetchCategory.initiate(group.id),
          ).unwrap();
          const sortedCats = [...(cats || [])].sort(
            (a: any, b: any) => (a.position ?? 9999) - (b.position ?? 9999),
          );
          groups.push({ ...group, categories: sortedCats });
          (cats || []).forEach((cat: any) => {
            allCats.push({
              ...cat,
              itemGroupId: group.id,
              itemGroupName: group.name,
              isDeal: false,
            });
          });
        } catch {
          groups.push({ ...group, categories: [] });
        }
      }

      if (!cancelled) {
        setLoadedItemGroups(groups);
        onCategoriesLoaded?.(allCats);
        onItemGroupsLoaded?.(groups);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, sortedItemGroups]);

  // Auto-select first item group + first category on initial load.
  useEffect(() => {
    if (autoSelectedRef.current || loadedItemGroups.length === 0) return;
    if (selectedItemGroup?.id != null) {
      autoSelectedRef.current = true;
      return;
    }
    autoSelectedRef.current = true;

    const firstGroup = loadedItemGroups[0];
    if (!firstGroup) return;

    dispatch(setItemGroup({ id: firstGroup.id, name: firstGroup.name }));

    const firstCat = firstGroup.categories?.[0];
    if (firstCat) {
      dispatch(
        setCategory({
          id: firstCat.id,
          name: firstCat.name,
          itemGroupId: firstCat.itemGroupId,
          itemGroupName: firstGroup.name,
        } as any),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedItemGroups]);

  // Prefetch carousel images.
  const carouselImagePrefetchUrls = useMemo(() => {
    return sortedItemGroups
      .map((g: any) => imageUrlConverter(g?.imgURL ?? '', true, 'original'))
      .filter(Boolean) as string[];
  }, [sortedItemGroups]);

  useEffect(() => {
    if (carouselImagePrefetchUrls.length === 0) return;
    prefetchCategoryImageUrls(carouselImagePrefetchUrls);
  }, [carouselImagePrefetchUrls]);

  // Build carousel tiles — item groups only, no Quick Access.
  const carouselItemGroups = useMemo(() => {
    const groups = sortedItemGroups
      .filter((g: any) => Number(g?.id) !== SLICE_HUB_ID)
      .map((g: any) => ({
        id: g.id,
        name: g.name,
        itemGroupId: g.id,
        imgURL: g.imgURL ?? '',
        isDealHub: false,
        isDeal: false,
      }));

    if ((dealsData as any[]).length > 0) {
      groups.push({
        id: 0,
        name: 'Deals',
        itemGroupId: 0,
        imgURL: '',
        isDealHub: true,
        isDeal: false,
      });
    }

    return groups;
  }, [sortedItemGroups, dealsData]);

  const onItemClick = (item: any) => {
    if (item.isDealHub) {
      dispatch(setItemGroup({ id: 0, name: 'Deals' }));
      dispatch(setCategory({ id: 0, name: 'Deals', isDealHub: true } as any));
      return;
    }

    // Set item group (clears category in reducer automatically).
    dispatch(setItemGroup({ id: item.id, name: item.name }));

    // Auto-select first category of the chosen item group.
    const group = loadedItemGroups.find((g: any) => g.id === item.id);
    const firstCat = group?.categories?.[0];
    if (firstCat) {
      dispatch(
        setCategory({
          id: firstCat.id,
          name: firstCat.name,
          itemGroupId: firstCat.itemGroupId,
          itemGroupName: item.name,
        } as any),
      );
    }
  };

  if (isLoading || dealsLoading) {
    return <div />;
  }
  if (sortedItemGroups.length === 0) {
    return (
      <div className="py-[20px] flex flex-col gap-4 justify-center items-center">
        <span className="text-lg font-semibold text-gray-dark">
          No Data Available
        </span>
        <span className="text-lg font-semibold text-gray-dark">
          Navigate to settings for sync menu.
        </span>
      </div>
    );
  }

  return (
    <div className="w-full shrink-0 bg-[#F3F4F6] px-3 py-2">
      <div
        className="grid gap-1.5"
        style={{
          gridTemplateColumns: `repeat(${carouselItemGroups.length}, 1fr)`,
        }}
      >
        {carouselItemGroups.map((item: any) => {
          const isSelected = selectedItemGroup?.id === item.id;
          return (
            <button
              key={item.id ?? item.name}
              type="button"
              onClick={() => onItemClick(item)}
              className={[
                'flex min-h-[72px] w-full flex-col items-center rounded-xl px-2 text-center text-[14px] font-bold leading-tight transition-all duration-150 select-none',
                isSelected
                  ? 'justify-center py-2 bg-primary text-white shadow-md ring-2 ring-primary/30'
                  : 'justify-center py-2 bg-white text-gray-700 shadow-sm hover:bg-primary-light hover:text-primary hover:shadow-md',
              ].join(' ')}
            >
              <span className="line-clamp-2 break-words">{item.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ItemGroupView;
