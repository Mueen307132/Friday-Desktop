import { createSlice } from '@reduxjs/toolkit';
import { DISCOUNT } from 'utils/types';
import { addToCart, resetCart } from '../cart/cart.slice';
import { DealType } from '../cart/types';
import {
  dealCardLineMatch,
  recomputePizzaModifierPricesInState,
} from './menu.helper';

interface BasicInfo {
  id: number | null;
  name: string;
}

export interface ProductState extends BasicInfo {
  salePrice: number;
  taxId: number;
  hasModifiers?: boolean;
  hasVariants?: boolean;
  productDiscount: DISCOUNT | null;
  quantity?: number;
  dealSalePrice?: number;
  dealCount?: number;
  isOpenPriceProduct?: boolean;
  categoryName?: string;
  itemGroupName?: string;
  categoryId?: number;
  itemGroupId?: number | null;
  variantName?: string;
  index?: number;
  customQty?: number;
  unitOfMeasure?: string | null;
  optionKey?: number;
  optionLabel?: string;
  /** Max selections per option group (deal); used by `addProductToDeal`. */
  requiredQuantity?: number;
  /** Deal builder / cart line: used for topping free-modifier rules. */
  isDealProduct?: boolean;
  internalId?: string;
  /** Deal only: ProductVariant ids allowed for this product (from DealProduct rows). */
  dealAllowedVariantIds?: number[];
  /** Deal only: per-variant sale price keyed by ProductVariant id (from DealProduct rows). */
  dealVariantPriceMap?: Record<number, number>;
  discountApplicable?: boolean;
}

export interface ModifierValueState extends BasicInfo {
  salePrice: number;
  parentId: number;
}

export interface ModifierState extends BasicInfo {
  modifersValues?: ModifierValueState[];
  selectedCount?: number;
  modifierId: number;
  compulsory?: boolean;
  allowedSelection?: number;
  /** From modifier grid; used when recomputing non-deal free slots per group. */
  compulsoryCount?: number;
}

export interface VariantState extends BasicInfo {
  salePrice: number;
  taxId: number;
  hasModifiers?: boolean;
  discount?: any;
  productDiscount: DISCOUNT | null;
  selection:
    | {
        [key: number]: {
          id: number;
          name: string;
          originalValueId: number;
          originalValueName?: string;
        };
      }
    | {};
}

export interface IState {
  currentSelection: {
    itemGroup: BasicInfo;
    category: BasicInfo;
    product: ProductState;
    variant: VariantState;
    modifiers: { [key: string]: ModifierState };
    notes?: string;
  };
  activeModifierValue: ModifierValueState;
  activeModifier: number;
  modifierVariantModalVisible: boolean;
  productViewVisible: boolean;
  modifierViewVisible: boolean;
  variantVisible: boolean;
  modifierSubViewVisible: boolean;
  variantOptions: any;
  variantData: any;
  deal: DealType;
  selectedBillVal: number;
  /**
   * When true, `useFetchAndSeedModifiers` skips seeding so upsize/downsize
   * migrated modifiers are not replaced by default API seed after refetch.
   */
  suppressModifierApiAutoSeed: boolean;
  /** True while the modifier seed query is in flight — Add to Cart / Update are disabled. */
  isModifierSeeding: boolean;
  /** Variant/toppings flow: pick variant first, then modifiers (non-deal products with variants). */
  productConfigStep: 'variant' | 'modifiers';
  /** True while user is in advance-order flow (e.g. Quick Access); toggle via `setAdvancedOrderFlow` / `setIsAdvancedOrder`. */
  isAdvancedOrder: boolean;
  /** When set, which quick-access entry started the flow (`order` vs `list`) for modal copy / next steps. */
  advancedOrderQuickKind: 'order' | 'list' | null;
  /** Scheduled date/time for advance order, ISO 8601 in UTC (set from schedule modal). */
  advancedOrderScheduledAtUtc: string | null;
  /**
   * Paid advance order still parked: user tapped Modify — baseline total to compare vs cart.
   */
  paidAdvanceParkedModify: {
    baselineTotal: number;
    orderId: number;
  } | null;
  /**
   * When set, the user is editing an existing deal instance from the cart.
   * Stores which deal instance to replace on confirm.
   */
  editingDeal: {
    dealInternalId: string;
    dealCount: number;
    /** The deal's category id — used to detect if the user abandoned and opened a different deal. */
    dealId: number;
  } | null;
  /** Products queued for multi-select modifier flow. */
  pendingMultiProducts: Array<{
    product: ProductState;
    category: BasicInfo;
    itemGroup: BasicInfo;
  }>;
  /** Modifier values selected during multi-edit (separate from currentSelection.modifiers). */
  multiEditSelectedValues: Array<{
    modifierId: number;
    modifierValueId: number;
    name: string;
    salePrice: number;
  }>;
  /**
   * Modifier group names (lowercase) that are applicable to ALL selected cart items.
   * null = not in multi-edit or not yet computed.
   */
  multiEditApplicableModifierNames: string[] | null;
}

const EmptyState = {
  itemGroup: {
    id: null,
    name: '',
  },
  category: {
    id: null,
    name: '',
  },
  product: {
    id: 0,
    name: '',
    salePrice: 0,
    taxId: 0,
    productDiscount: null,
  },
  modifiers: {},
  variant: {
    id: 0,
    name: '',
    salePrice: 0,
    taxId: 0,
    productDiscount: null,
    selection: {},
  },
  notes: '',
};

const initialState: IState = {
  currentSelection: EmptyState,
  activeModifier: 0,
  activeModifierValue: { id: 0, name: '', salePrice: 0, parentId: 0 },
  productViewVisible: false,
  modifierViewVisible: false,
  modifierVariantModalVisible: false,
  variantVisible: false,
  selectedBillVal: -1,
  modifierSubViewVisible: false,
  variantOptions: [],
  variantData: null,
  deal: { id: 0, name: '', requiredProd: 0, products: [] },
  suppressModifierApiAutoSeed: false,
  isModifierSeeding: false,
  productConfigStep: 'variant',
  isAdvancedOrder: false,
  advancedOrderQuickKind: null,
  advancedOrderScheduledAtUtc: null,
  paidAdvanceParkedModify: null,
  editingDeal: null,
  pendingMultiProducts: [],
  multiEditSelectedValues: [],
  multiEditApplicableModifierNames: null,
};
const menuSlice = createSlice({
  name: 'menuReducer',
  initialState,
  reducers: {
    // Update Itemgroup Visible State
    setItemGroup: (state: IState, action) => {
      state.currentSelection.itemGroup = action.payload;
      state.currentSelection.category = { id: null, name: '' };
      state.currentSelection.product = {
        id: 0,
        name: '',
        salePrice: 0,
        taxId: 0,
        productDiscount: null,
      };
      state.currentSelection.modifiers = {};
      state.currentSelection.variant = {
        id: 0,
        name: '',
        salePrice: 0,
        taxId: 0,
        productDiscount: null,
        selection: {},
      };
    },
    /* --------Item Group End-------- */
    // Update Category Visible State
    setCategory: (state: IState, action) => {
      state.currentSelection.category = action.payload;
      state.currentSelection.product = {
        id: 0,
        name: '',
        salePrice: 0,
        taxId: 0,
        productDiscount: null,
      };
      state.productViewVisible = !state.modifierViewVisible;
    },

    /* --------Category End-------- */

    // Update Product Visible State
    setProductViewVisible: (state: IState) => {
      state.productViewVisible = !state.productViewVisible;
    },
    setProduct: (state: IState, action) => {
      const prevId = state.currentSelection.product?.id;
      const next = action.payload;
      const nextId = next?.id;
      if (Number(prevId) !== Number(nextId)) {
        state.currentSelection.variant = {
          id: 0,
          name: '',
          salePrice: 0,
          taxId: 0,
          productDiscount: null,
          selection: {},
        };
        state.currentSelection.modifiers = {};
        state.currentSelection.notes = '';
        state.suppressModifierApiAutoSeed = false;
      }
      state.currentSelection.product = {
        ...next,
        salePrice: next.hasVariants ? 0 : next.salePrice,
      };
      if (Number(prevId) !== Number(nextId)) {
        const ig = state.currentSelection.itemGroup;
        state.productConfigStep =
          next?.hasVariants && ig?.id != null && Number(ig.id) !== 0
            ? 'variant'
            : 'modifiers';
      }
    },

    /* --------Product End-------- */

    setProductConfigStep: (
      state: IState,
      action: { payload: 'variant' | 'modifiers' },
    ) => {
      state.productConfigStep = action.payload;
    },
    setIsAdvancedOrder: (state: IState, action: { payload: boolean }) => {
      state.isAdvancedOrder = Boolean(action.payload);
      if (!state.isAdvancedOrder) state.advancedOrderQuickKind = null;
    },
    setAdvancedOrderFlow: (
      state: IState,
      action: {
        payload:
          | { active: false }
          | { active: true; quickKind: 'order' | 'list' };
      },
    ) => {
      if (!action.payload.active) {
        state.isAdvancedOrder = false;
        state.advancedOrderQuickKind = null;
        state.paidAdvanceParkedModify = null;
      } else {
        state.isAdvancedOrder = true;
        state.advancedOrderQuickKind = action.payload.quickKind;
      }
    },
    setPaidAdvanceParkedModify: (
      state: IState,
      action: {
        payload: { baselineTotal: number; orderId: number } | null;
      },
    ) => {
      state.paidAdvanceParkedModify = action.payload;
    },
    setAdvancedOrderScheduledAtUtc: (
      state: IState,
      action: { payload: string | null },
    ) => {
      state.advancedOrderScheduledAtUtc = action.payload;
    },

    // Update Variant And Modifier Visible State
    setVariantAndModalViewVisible: (state: IState) => {
      state.modifierVariantModalVisible = !state.modifierVariantModalVisible;
      state.variantVisible = !state.variantVisible;
    },
    setModifierAndModalViewVisible: (state: IState) => {
      state.modifierVariantModalVisible = !state.modifierVariantModalVisible;
      state.modifierViewVisible = !state.modifierViewVisible;
    },
    setModifierViewVisible: (state: IState, action) => {
      state.modifierViewVisible = action.payload;
    },
    setModiferSubViewVisible: (state: IState, action) => {
      state.activeModifierValue = action.payload.modifierValue;
      state.modifierSubViewVisible = action.payload.visible;
    },

    setVariantViewVisible: (state: IState, action) => {
      if (action.payload) {
        state.activeModifier = 0;
      }
      state.variantVisible = action.payload;
    },
    setVariantValueSelection: (state: IState, action) => {
      const { preserveModifiers, ...variantPayload } = action.payload || {};
      const prevVariantId = state.currentSelection.variant?.id;
      const nextVariantId = variantPayload?.id;
      const variantRowChanged =
        prevVariantId != null &&
        nextVariantId != null &&
        Number(prevVariantId) !== Number(nextVariantId);

      state.currentSelection.variant = variantPayload;
      state.currentSelection.product = {
        ...state.currentSelection.product,
        salePrice: variantPayload.salePrice,
        productDiscount: variantPayload.productDiscount,
      };
      const { variant } = state.currentSelection;

      if (variant?.hasModifiers) {
        state.modifierViewVisible = true;
      } else {
        state.modifierViewVisible = false;
      }
      // Always drop modifiers when the resolved variant row changes (edit mode used to pass
      // preserveModifiers: true and keep stale modifier trees in Redux).
      if (variantRowChanged) {
        state.currentSelection.modifiers = {};
        state.suppressModifierApiAutoSeed = false;
      } else if (!preserveModifiers) {
        state.currentSelection.modifiers = {};
      }
    },
    seedDefaultModifiers: (state: IState, action) => {
      state.currentSelection.modifiers = action.payload;
    },
    addModifierValueDirectly: (state: IState, action) => {
      const { modifiers } = state.currentSelection;
      const selected = modifiers[`${action?.payload?.modifierId}`];

      const updatedModifier = {
        ...selected,
        id: action.payload.modifierId,
        modifierId: action.payload.modifierId,
        name: action.payload.name ? action.payload.name : selected.name,
        modifersValues: [
          ...(selected?.modifersValues ?? []),
          action.payload.value,
        ],
      };

      state.currentSelection.modifiers[`${action?.payload?.modifierId}`] =
        updatedModifier;
    },
    removeModifierValue: (state: IState, action) => {
      const { modifiers } = state.currentSelection;
      const selected = modifiers[`${action?.payload?.modifierId}`];
      if (selected) {
        const updatedValues =
          selected?.modifersValues?.filter(
            (val) =>
              val.id !== action?.payload?.id &&
              val.parentId !== action.payload.id,
          ) ?? [];
        const updatedModifier = {
          ...selected,
          modifersValues: updatedValues,
        };
        state.currentSelection.modifiers[`${action?.payload?.modifierId}`] =
          updatedModifier;
      }
    },
    recomputePizzaModifierPrices: (state: IState) => {
      const { modifiers, product } = state.currentSelection;
      if (!modifiers || Object.keys(modifiers).length === 0) return;
      const ig = state.currentSelection.itemGroup;
      const productForDeal = {
        ...product,
        isDealProduct: product.isDealProduct ?? Number(ig?.id) === 0,
      };
      state.currentSelection.modifiers = recomputePizzaModifierPricesInState(
        modifiers,
        productForDeal,
      );
    },
    /* --------Variant And Modifier End-------- */
    seedModifiersInState: (state: IState, action) => {
      const modifiers = { ...state?.currentSelection?.modifiers };
      const existing = modifiers[`${action?.payload?.id}`];
      modifiers[`${action?.payload?.id}`] = {
        name: action?.payload?.name,
        modifierId: action.payload?.modifierId,
        id: action?.payload?.id,
        compulsory: action?.payload?.compulsory,
        allowedSelection: action?.payload?.allowedSelection,
        compulsoryCount: action?.payload?.compulsoryCount,
        // Always initialise modifersValues so setModifierValue never crashes on undefined.
        modifersValues: existing?.modifersValues ?? [],
        selectedCount: existing?.selectedCount ?? 0,
      };
      state.currentSelection.modifiers = modifiers;
    },
    seedDeal: (state: IState, action) => {
      state.deal = {
        id: action.payload.id,
        name: action.payload.name,
        requiredProd: action.payload.requiredProd,
        products: action.payload.products,
      };
      // When the deal is cleared (after add/update), also clear any editing context.
      if (action.payload.id === 0) {
        state.editingDeal = null;
      }
    },
    setEditingDeal: (
      state: IState,
      action: {
        payload: {
          dealInternalId: string;
          dealCount: number;
          dealId: number;
        } | null;
      },
    ) => {
      state.editingDeal = action.payload;
    },
    addProductToDeal: (state: IState, action) => {
      const raw = action.payload as ProductState & {
        skipDealOptionSlotCap?: boolean;
      };
      const { skipDealOptionSlotCap, ...rest } = raw;
      const incoming = rest as ProductState;
      const optKey = Number(incoming?.optionKey ?? 0);
      const rq = incoming?.requiredQuantity;
      const maxSlots = typeof rq === 'number' && rq > 0 ? rq : 1;

      let next = [...state.deal.products];

      if (skipDealOptionSlotCap) {
        next.push(incoming);
        state.deal = { ...state.deal, products: next };
        return;
      }

      const unitsInGroup = next
        .filter((item: any) => Number(item?.optionKey ?? 0) === optKey)
        .reduce(
          (sum: number, item: any) => sum + (Number(item.quantity) || 1),
          0,
        );

      let toAdd = { ...incoming };
      if (!toAdd.internalId) {
        const rawVid =
          (incoming as any)?.variant?.id ?? (incoming as any)?.variantId ?? 0;
        const vidNum = Number(rawVid);
        let variantPart =
          Number.isFinite(vidNum) && vidNum > 0
            ? String(vidNum)
            : String(toAdd.variantName || '')
                .replace(/[^a-zA-Z0-9_-]/g, '')
                .slice(0, 40) || '0';
        if (variantPart === '0') variantPart = String(toAdd.id);
        toAdd = {
          ...toAdd,
          internalId: `product_${variantPart}`,
        };
      }

      const addUnits = Number(incoming.quantity) || 1;

      // One add = one deal line (no merging duplicate lines into quantity).
      if (unitsInGroup + addUnits <= maxSlots) {
        next.push({
          ...toAdd,
          quantity: addUnits,
        });
      } else if (unitsInGroup < maxSlots) {
        next.push({
          ...toAdd,
          quantity: maxSlots - unitsInGroup,
        });
      } else {
        const firstIdx = next.findIndex(
          (item: any) => Number(item?.optionKey ?? 0) === optKey,
        );
        if (firstIdx >= 0) {
          next.splice(firstIdx, 1);
        }
        next.push({
          ...toAdd,
          quantity: addUnits,
        });
      }

      state.deal = { ...state.deal, products: next };
    },
    decrementDealProductCard: (state: IState, action) => {
      const { optionKey, productId, variantName, variantId } =
        action.payload as {
          optionKey: number;
          productId: number;
          variantName?: string;
          variantId?: number | null;
        };
      const card = {
        id: productId,
        optionKey,
        variantName: variantName ?? '',
        variantId: variantId ?? null,
      };
      const next = [...state.deal.products];
      for (let i = next.length - 1; i >= 0; i--) {
        if (dealCardLineMatch(next[i] as any, card)) {
          next.splice(i, 1);
          state.deal = { ...state.deal, products: next };
          return;
        }
      }
    },
    setModifier: (state: IState, action) => {
      if (state.variantVisible) {
        state.variantVisible = false;
      }
      state.activeModifier = action?.payload;
    },

    setModifierValue: (state: IState, action) => {
      const { modifiers } = state.currentSelection;
      const selected = modifiers[`${state?.activeModifier}`];
      // Check already exist
      const filteredValue =
        selected?.modifersValues?.filter(
          (val) => val.id === action?.payload?.id,
        ) ?? [];
      if (filteredValue?.length > 0) {
        // If value already exist
        const updatedValues =
          selected?.modifersValues?.filter(
            (val) =>
              val.id !== action?.payload?.id &&
              val.parentId !== action.payload.id,
          ) ?? [];
        const updatedModifier = {
          ...selected,
          modifersValues: updatedValues,
          selectedCount: selected?.selectedCount
            ? selected.selectedCount - 1
            : selected?.selectedCount,
        };
        state.currentSelection.modifiers[`${state?.activeModifier}`] =
          updatedModifier;
      } else {
        const { subValue, ...rest } = action.payload;
        const modifierValues = selected.modifersValues ?? [];
        // If value not exist
        const updatedModifier = {
          ...selected,
          modifersValues: subValue
            ? [...modifierValues, rest, subValue]
            : [...modifierValues, rest],
          selectedCount: selected?.selectedCount
            ? selected.selectedCount + 1
            : 1,
        };

        state.modifierSubViewVisible = false;
        state.currentSelection.modifiers[`${state?.activeModifier}`] =
          updatedModifier;
      }
    },
    setVariantOptions: (state: IState, action) => {
      state.variantOptions = action.payload;
    },
    setVariantData: (state: IState, action) => {
      state.variantData = action.payload;
    },
    setSuppressModifierApiAutoSeed: (state: IState, action) => {
      state.suppressModifierApiAutoSeed = Boolean(action.payload);
    },
    setIsModifierSeeding: (state: IState, action) => {
      state.isModifierSeeding = Boolean(action.payload);
    },
    /* --------Modifier & Variant End-------- */

    setSelectionNotes: (state: IState, action: { payload: string }) => {
      state.currentSelection.notes = action.payload;
    },
    resetProductState: (state: IState) => {
      state.currentSelection.product = {
        id: 0,
        name: '',
        salePrice: 0,
        taxId: 0,
        productDiscount: null,
      };
      state.currentSelection.notes = '';
      state.productViewVisible = false;
    },
    resetModifiersOnly: (state: IState) => {
      state.currentSelection.modifiers = {};
      state.modifierVariantModalVisible = false;
      state.activeModifier = 0;
      state.activeModifierValue = {
        id: 0,
        name: '',
        salePrice: 0,
        parentId: 0,
      };
      state.modifierViewVisible = true;
    },
    addPendingMultiProduct: (
      state: IState,
      action: { payload: { product: ProductState; category: BasicInfo; itemGroup: BasicInfo } },
    ) => {
      const idx = state.pendingMultiProducts.findIndex(
        (p) => p.product.id === action.payload.product.id,
      );
      if (idx >= 0) {
        state.pendingMultiProducts.splice(idx, 1);
      } else {
        state.pendingMultiProducts.push(action.payload);
      }
    },
    clearPendingMultiProducts: (state: IState) => {
      state.pendingMultiProducts = [];
    },
    toggleMultiEditValue: (
      state: IState,
      action: { payload: { modifierId: number; modifierValueId: number; name: string; salePrice: number } },
    ) => {
      const idx = state.multiEditSelectedValues.findIndex(
        (v) => v.modifierValueId === action.payload.modifierValueId &&
               v.modifierId === action.payload.modifierId,
      );
      if (idx >= 0) {
        state.multiEditSelectedValues.splice(idx, 1);
      } else {
        state.multiEditSelectedValues.push(action.payload);
      }
    },
    clearMultiEditValues: (state: IState) => {
      state.multiEditSelectedValues = [];
    },
    setMultiEditApplicableModifierNames: (
      state: IState,
      action: { payload: string[] | null },
    ) => {
      state.multiEditApplicableModifierNames = action.payload;
    },
    /** Add one instance of a modifier value (allows duplicates — for quantity-style modifiers). */
    addModifierValueOnce: (state: IState, action: { payload: ModifierValueState }) => {
      const selected = state.currentSelection.modifiers[`${state.activeModifier}`];
      if (!selected) return;
      selected.modifersValues = [...(selected.modifersValues ?? []), action.payload];
      selected.selectedCount = (selected.selectedCount ?? 0) + 1;
    },
    /** Remove exactly one instance of a modifier value by id. */
    removeModifierValueOnce: (state: IState, action: { payload: number }) => {
      const selected = state.currentSelection.modifiers[`${state.activeModifier}`];
      if (!selected) return;
      const idx = (selected.modifersValues ?? []).findLastIndex?.(
        (v) => v.id === action.payload && v.parentId === 0,
      ) ?? -1;
      if (idx < 0) return;
      selected.modifersValues = [
        ...(selected.modifersValues ?? []).slice(0, idx),
        ...(selected.modifersValues ?? []).slice(idx + 1),
      ];
      selected.selectedCount = Math.max(0, (selected.selectedCount ?? 1) - 1);
    },
    resetModifierState: (state: IState) => {
      state.currentSelection.modifiers = {};
      state.currentSelection.notes = '';
      state.suppressModifierApiAutoSeed = false;
      state.modifierVariantModalVisible = false;
      state.activeModifier = 0;
      state.activeModifierValue = {
        id: 0,
        name: '',
        salePrice: 0,
        parentId: 0,
      };
      state.currentSelection.product = EmptyState.product;
      state.modifierViewVisible = false;
      state.modifierVariantModalVisible = false;
      state.productConfigStep = 'variant';
    },
    resetVariantState: (state: IState) => {
      state.variantVisible = false;
      state.modifierVariantModalVisible = false;
      state.variantOptions = [];
      state.variantData = null;
      state.currentSelection.variant = {
        id: 0,
        name: '',
        salePrice: 0,
        taxId: 0,
        productDiscount: null,
        selection: {},
      };
    },

    setSelectedBill: (state: IState, action) => {
      state.selectedBillVal = action.payload;
    },
  },
  extraReducers(builder) {
    builder.addCase(addToCart, (state: IState, action) => {
      const cartItem = (action.payload as any)?.cartItem;
      const isDealFlow = Number(cartItem?.itemGroup?.id) === 0;
      const prodName = String(cartItem?.name ?? '').toLowerCase();
      const isCustomizeOrCalzone =
        prodName.includes('customize') || prodName.includes('calzone');
      if (isDealFlow || isCustomizeOrCalzone) {
        state.currentSelection.itemGroup = EmptyState.itemGroup;
        state.currentSelection.category = EmptyState.category;
      }
      state.currentSelection.product = EmptyState.product;
      state.currentSelection.modifiers = {};
      state.suppressModifierApiAutoSeed = false;
      state.currentSelection.variant = {
        id: 0,
        name: '',
        salePrice: 0,
        taxId: 0,
        productDiscount: null,
        selection: {},
      };
      state.activeModifierValue = {
        id: 0,
        name: '',
        salePrice: 0,
        parentId: 0,
      };
      state.activeModifier = 0;
      state.productViewVisible = false;
      state.modifierViewVisible = false;
      state.modifierVariantModalVisible = false;
      state.modifierSubViewVisible = false;
      state.variantVisible = false;
      state.productConfigStep = 'variant';
    });
    builder.addCase(resetCart, (state: IState) => {
      state.isAdvancedOrder = false;
      state.advancedOrderQuickKind = null;
      state.advancedOrderScheduledAtUtc = null;
      state.paidAdvanceParkedModify = null;
      state.currentSelection.product = EmptyState.product;
      state.currentSelection.modifiers = {};
      state.activeModifier = 0;
      state.modifierViewVisible = false;
      state.suppressModifierApiAutoSeed = false;
    });
  },
});

export const {
  setItemGroup,
  setCategory,
  setProduct,
  setModifier,
  setModifierValue,
  setModifierViewVisible,
  resetModifiersOnly,
  setModifierAndModalViewVisible,
  setProductViewVisible,
  setVariantViewVisible,
  setModiferSubViewVisible,
  setVariantAndModalViewVisible,
  setVariantValueSelection,
  resetProductState,
  seedModifiersInState,
  resetVariantState,
  resetModifierState,
  setVariantOptions,
  seedDeal,
  addProductToDeal,
  decrementDealProductCard,

  setSelectedBill,
  seedDefaultModifiers,
  removeModifierValue,
  addModifierValueDirectly,
  recomputePizzaModifierPrices,
  setVariantData,
  setSuppressModifierApiAutoSeed,
  setIsModifierSeeding,
  setProductConfigStep,
  setIsAdvancedOrder,
  setAdvancedOrderFlow,
  setAdvancedOrderScheduledAtUtc,
  setPaidAdvanceParkedModify,
  setEditingDeal,
  addPendingMultiProduct,
  clearPendingMultiProducts,
  toggleMultiEditValue,
  clearMultiEditValues,
  setMultiEditApplicableModifierNames,
  addModifierValueOnce,
  removeModifierValueOnce,
  setSelectionNotes,
} = menuSlice.actions;
export const menuReducer = menuSlice.reducer;
