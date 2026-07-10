import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { MODIFIER } from 'utils/types';
import { setModifier } from '../../menu.slice';
import { getModifierColorTheme } from 'renderer/utils/categoryColorTheme';

type SideBarItemType = {
  modifier: MODIFIER;
};

function ModifierSidebarItem({ modifier }: SideBarItemType) {
  const dispatch = useAppDispatch();
  const activeModifier = useAppSelector((state) => state.menu.activeModifier);
  const modifiers = useAppSelector(
    (state) => state.menu.currentSelection.modifiers,
  );
  const selectedModifier = modifiers[`${modifier?.id}`];
  const isActive = activeModifier === modifier?.id;

  const theme = getModifierColorTheme(modifier?.name ?? '');
  const accentColor = theme.isDefault ? '#1D4ED8' : theme.bg;

  return (
    <div
      className="flex cursor-pointer select-none flex-col justify-center rounded-lg border mb-1.5 overflow-hidden transition-all duration-150"
      style={{
        borderColor: isActive ? accentColor : `${accentColor}25`,
        backgroundColor: isActive ? accentColor : `${accentColor}40`,
        borderLeftWidth: '4px',
        borderLeftColor: accentColor,
        boxShadow: isActive ? `0 0 0 1px ${accentColor}33` : 'none',
      }}
      onClick={() => dispatch(setModifier(modifier?.id))}
      aria-hidden="true"
    >
      <div className="px-3 py-2.5">
        <p
          className="text-sm font-semibold leading-tight"
          style={{ color: isActive ? '#ffffff' : '#1F2937' }}
        >
          {modifier?.name}
        </p>
        <p className={`text-xs mt-0.5 ${isActive ? 'text-white/70' : 'text-gray-400'}`}>
          {modifier?.compulsory
            ? `${modifier.maxSelectionAllowed} required`
            : `${selectedModifier?.selectedCount ?? 0} selected`}
        </p>
      </div>
    </div>
  );
}

export default ModifierSidebarItem;
