import type { NavigateFunction } from 'react-router-dom';
import type { AppDispatch } from 'renderer/lib/store';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import { setItemGroup } from './menu.slice';

/** Router location state set when opening variant flow from `MenuQuickAccess` Customize. */
export type VariantLocationState = {
  fromQuickAccessCustomize?: boolean;
};

export function readFromQuickAccessCustomize(
  state: unknown,
): state is VariantLocationState {
  return Boolean(
    state &&
      typeof state === 'object' &&
      (state as VariantLocationState).fromQuickAccessCustomize === true,
  );
}

/** Clears item group + category so `MenuQuickAccess` shows (`category.id` / `itemGroup.id` both null). */
export function exitVariantFlowToQuickAccessMenu(
  dispatch: AppDispatch,
  navigate: NavigateFunction,
) {
  dispatch(setItemGroup({ id: null, name: '' } as any));
  navigate(APP_ROUTES.menuFullPath, { replace: true, state: {} });
}
