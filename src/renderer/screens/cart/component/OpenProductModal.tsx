import { useState } from 'react';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { GetDefaultCurrency } from 'utils/helper';
import { btnClose } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import { PRODUCT_WITH_DISCOUNT } from 'utils/types';
import { ProductState, setProduct } from 'renderer/screens/menu/menu.slice';
import { addToCart } from '../cart.slice';

function OpenProductModal({
  onCloseModal,
  product,
  getUniqueId,
}: {
  onCloseModal: () => void;
  product: PRODUCT_WITH_DISCOUNT;
  getUniqueId: () => string[];
}) {
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [activeInput, setActiveInput] = useState<'price' | 'quantity'>('price');
  const {
    currentSelection: {
      modifiers,
      product: selectedProd,
      category,
      itemGroup,
      variant,
    },
    deal,
  } = useAppSelector((state) => state.menu);
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const storeTaxes = useAppSelector((state) => state.store.taxes);

  const dispatch = useAppDispatch();
  const handleKeyClick = (key: string) => {
    if (activeInput === 'price') {
      if (key === '.' && price.includes('.')) return;
      if (price.includes('.') && price.split('.')[1].length >= 2) return;
      setPrice((prev) => formatToTwoDecimals(prev + key));
    } else {
      if (key === '.' && quantity.includes('.')) return;
      setQuantity((prev) => prev + key);
      if (product.salePrice) {
        setPrice((parseFloat(quantity + key) * product.salePrice).toFixed(2));
      }
    }
  };
  const formatToTwoDecimals = (value: string) => {
    if (value.includes('.')) {
      const parts = value.split('.');
      if (parts[1].length > 2) {
        return `${parts[0]}.${parts[1].slice(0, 2)}`;
      }
    }
    return value;
  };

  const handleDelete = () => {
    if (activeInput === 'price') {
      setPrice((prev) => prev.slice(0, -1));
    } else {
      setQuantity((prev) => prev.slice(0, -1));
      if (product.salePrice) {
        setPrice(
          (parseFloat(quantity.slice(0, -1)) * product.salePrice).toFixed(2),
        );
      }
    }
  };

  const handleSave = () => {
    const priceValue = parseFloat(price) || 0;
    const quantityValue = parseFloat(quantity) || 0;

    const currentProd: ProductState = {
      id: product.id,
      name: product.name,
      salePrice: priceValue,
      taxId: product?.taxId,
      hasModifiers: product.hasModifiers,
      hasVariants: product.hasVariants,
      productDiscount: product?.productDiscount,
      customQty: quantityValue,
      unitOfMeasure: product.unitOfMeasure,
    };

    dispatch(setProduct(currentProd));
    const internalId = product.hasVariants
      ? `custom${getUniqueId()}_${variant?.id}_${quantityValue}`
      : `custom${getUniqueId()}_${product?.id}_${quantityValue}`;
    const productCustom = {
      internalId,
      ...currentProd,
      hasModifiers: false,
      modifiers: modifiers,
      variant,
      itemGroup,
      category,
    };

    dispatch(
      addToCart({
        cartItem: productCustom,
        storeTaxes,
        exclusiveTax: priceExclusiveTax,
      }),
    );
    onCloseModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="relative bg-white p-6 rounded-lg shadow-xl w-full max-w-md mx-4 outline-none">
        {/* Modal Header */}
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-semibold text-gray-800">
            {STRINGS.openProduct}
          </h3>
          <button
            onClick={onCloseModal}
            className="text-gray-500 hover:text-gray-700 transition-colors outline-none focus:ring-2 focus:ring-blue-500 rounded"
          >
            <img src={btnClose} alt="Close" className="w-6 h-6" />
          </button>
        </div>

        {/* Input Fields */}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Quantity ({product.unitOfMeasure})
          </label>
          <input
            type="text"
            value={quantity}
            onChange={(e) => {
              let value = e.target.value.replace(/[^0-9.]/g, '');
              const decimalCount = (value.match(/\./g) || []).length;
              if (decimalCount > 1) {
                value = value.substring(0, value.lastIndexOf('.'));
              }
              setQuantity(value);
              if (product.salePrice) {
                setPrice((parseFloat(value) * product.salePrice).toFixed(2));
              }
            }}
            className="w-full px-4 py-3 border border-gray-300 rounded-md text-lg outline-none"
            placeholder="0.00"
            onFocus={() => setActiveInput('quantity')}
          />
        </div>

        {!product.salePrice && (
          <div className="space-y-6 mb-8">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Price
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-500">
                  $
                </span>
                <input
                  type="text"
                  value={price}
                  onChange={(e) => {
                    let value = e.target.value.replace(/[^0-9.]/g, '');
                    // Ensure only one decimal point
                    const decimalCount = (value.match(/\./g) || []).length;
                    if (decimalCount > 1) {
                      value = value.substring(0, value.lastIndexOf('.'));
                    }
                    // Format to 2 decimal places
                    value = formatToTwoDecimals(value);
                    setPrice(value);
                  }}
                  className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-md  text-lg outline-none"
                  placeholder="0.00"
                  onFocus={() => setActiveInput('price')}
                />
              </div>
            </div>
          </div>
        )}

        {/* Number Pad */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {[7, 8, 9, 4, 5, 6, 1, 2, 3, '.', 0, '<-'].map((key) => (
            <button
              key={key}
              type="button"
              className={`py-4 rounded-lg transition-all duration-200 text-xl font-medium outline-none focus:ring-2 focus:ring-blue-500 ${
                key === '<-'
                  ? 'bg-red-100 hover:bg-red-200 text-red-600'
                  : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
              }`}
              onClick={() =>
                key === '<-' ? handleDelete() : handleKeyClick(String(key))
              }
            >
              {key}
            </button>
          ))}
        </div>

        {/* Save Button */}
        <button
          className={`w-full py-3 px-4 rounded-md text-lg font-medium transition-colors outline-none focus:ring-2 focus:ring-blue-500 ${
            (!product.salePrice && !price) || !quantity
              ? 'bg-gray-300 cursor-not-allowed text-gray-500'
              : 'bg-blue-600 hover:bg-blue-700 text-white'
          }`}
          onClick={handleSave}
          disabled={!price || !quantity}
        >
          Save
        </button>
      </div>
    </div>
  );
}

export default OpenProductModal;
