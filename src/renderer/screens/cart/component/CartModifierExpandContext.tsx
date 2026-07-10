import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from 'react';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import {
  setAllModifierDetailsOpen as setAllModifierDetailsOpenAction,
  toggleAllModifierDetailsOpen,
} from '../cart.slice';

type CartModifierExpandContextValue = {
  allModifierDetailsOpen: boolean;
  setAllModifierDetailsOpen: (open: boolean) => void;
  toggleAllModifierDetails: () => void;
};

const CartModifierExpandContext =
  createContext<CartModifierExpandContextValue | null>(null);

export function CartModifierExpandProvider({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const allModifierDetailsOpen = useAppSelector(
    (state) => state.cart.allModifierDetailsOpen,
  );

  const setAllModifierDetailsOpen = useCallback(
    (open: boolean) => {
      dispatch(setAllModifierDetailsOpenAction(open));
    },
    [dispatch],
  );

  const toggleAllModifierDetails = useCallback(() => {
    dispatch(toggleAllModifierDetailsOpen());
  }, [dispatch]);

  const value = useMemo(
    () => ({
      allModifierDetailsOpen,
      setAllModifierDetailsOpen,
      toggleAllModifierDetails,
    }),
    [allModifierDetailsOpen, toggleAllModifierDetails],
  );

  return (
    <CartModifierExpandContext.Provider value={value}>
      {children}
    </CartModifierExpandContext.Provider>
  );
}

export function useCartModifierExpand(): CartModifierExpandContextValue | null {
  return useContext(CartModifierExpandContext);
}
