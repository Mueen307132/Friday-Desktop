/* eslint-disable jsx-a11y/no-static-element-interactions */
/* eslint-disable jsx-a11y/click-events-have-key-events */
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { angleBlack } from 'utils/icons';
import {
  resetModifierState,
  resetProductState,
  resetVariantState,
  setCategory,
} from '../../menu.slice';
import SearchInput from 'renderer/components/SearchInput';

type ProductsHeaderProps = {
  searchQuery: string;
  setSearchQuery: (value: string) => void;
};

function ProductsHeader({ searchQuery, setSearchQuery }: ProductsHeaderProps) {
  const disptach = useAppDispatch();
  const category = useAppSelector(
    (state) => state.menu.currentSelection.category,
  );

  const onBack = () => {
    disptach(resetProductState());
    disptach(setCategory({ id: 0, name: '' }));
    disptach(resetModifierState());
    disptach(resetVariantState());
  };

  const handleSearch = (value: string) => {
    setSearchQuery(value);
  };

  return (
    <div className="flex items-center justify-between gap-2 md:gap-4 h-[8%] min-h-[60px] bg-gray-light border-b-2 px-2 md:px-4 py-2">
      <div className="flex items-center gap-2 md:gap-3 flex-shrink-0">
        <div
          onClick={onBack}
          className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border-2 border-primary/50 bg-gradient-to-br from-primary-xlight to-primary-light shadow-sm transition hover:border-primary hover:from-primary-light hover:to-primary-xlight hover:shadow-md active:brightness-95"
          aria-hidden="true"
        >
          <img
            src={angleBlack}
            alt="arrow-back"
            className="h-5 w-5 md:h-6 md:w-6"
          />
        </div>
        <span className="text-xs md:text-sm lg:text-base font-bold bg-primary px-2 md:px-3 text-white py-1.5 md:py-2 rounded-md whitespace-nowrap">
          {category.name}
        </span>
      </div>
      <div className="flex-1 max-w-[400px]  mx-2 md:mx-auto">
        <SearchInput
          onChangeValue={handleSearch}
          placeholder="Search products..."
        />
      </div>
      <div className="w-[60px] md:w-[80px] flex-shrink-0"></div>
    </div>
  );
}

export default ProductsHeader;
