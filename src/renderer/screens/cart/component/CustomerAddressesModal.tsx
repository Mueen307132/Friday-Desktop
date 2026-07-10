import React, { useState, useEffect, useRef, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import {
  changeRefetch,
  setAddressesOptions,
  setCustomerAddress,
} from 'renderer/screens/customer/customer.slice';
import { setDeliveryNotes } from '../cart.slice';
import { NetworkContext } from 'renderer/lib/context/NetworkInfoContext';
import {
  customerApi,
  useEditCustomerMutation,
  useLazyFetchCustomerByIdQuery,
} from 'renderer/screens/customer/customer.api';

interface AddressModalProps {
  onClose: () => void;
  initialAddress?: string;
}

type GoogleAddressPrediction = {
  place_id: string;
  description: string;
};

const GOOGLE_MAPS_API_KEY = 'AIzaSyAh6x9Pfa602laq4ee664QEqoY8C-G4LFg';
const ADDRESS_LINE_SEPARATOR = ' ||#ADDR2#|| ';

const splitAddressLines = (fullAddress: string) => {
  if (!fullAddress) return { line1: '', line2: '' };
  const [line1, ...rest] = fullAddress.split(ADDRESS_LINE_SEPARATOR);
  return {
    line1: line1?.trim() ?? '',
    line2: rest.join(ADDRESS_LINE_SEPARATOR).trim(),
  };
};

const joinAddressLines = (line1: string, line2: string) => {
  const trimmedLine1 = line1.trim();
  const trimmedLine2 = line2.trim();
  if (!trimmedLine1) return trimmedLine2;
  if (!trimmedLine2) return trimmedLine1;
  return `${trimmedLine1}${ADDRESS_LINE_SEPARATOR}${trimmedLine2}`;
};

const formatAddressForDisplay = (fullAddress: string) => {
  const parsed = splitAddressLines(fullAddress);
  return parsed;
};

const normalizeAddress = (value: string) =>
  String(value || '')
    .replace(ADDRESS_LINE_SEPARATOR, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const toCustomerAddressPayload = (addr: any) => {
  const countryId = Number(addr?.countryId ?? addr?.country?.id ?? 0);
  const stateId   = Number(addr?.stateId   ?? addr?.state?.id   ?? 0);
  const cityId    = Number(addr?.cityId    ?? addr?.city?.id    ?? 0);

  const payload: Record<string, any> = {
    id: 0,
    address:       String(addr?.address       ?? ''),
    contactNumber: String(addr?.contactNumber ?? ''),
    email:         String(addr?.email         ?? ''),
    zipCode:       String(addr?.zipCode       ?? ''),
    entityId:      String(addr?.entityId      ?? ''),
    entityType:    Number(addr?.entityType    ?? 2),
    // Only include id in nested objects when the value is a real reference (> 0).
    // Sending id: 0 causes the backend to attempt a lookup for ID 0 and fail.
    country: countryId > 0
      ? { id: countryId, name: String(addr?.country?.name ?? '') }
      : { name: String(addr?.country?.name ?? '') },
    state: stateId > 0
      ? { id: stateId,   name: String(addr?.state?.name   ?? '') }
      : { name: String(addr?.state?.name   ?? '') },
    city: cityId > 0
      ? { id: cityId,    name: String(addr?.city?.name    ?? '') }
      : { name: String(addr?.city?.name    ?? '') },
  };

  // Only include top-level *Id fields when they carry a real value.
  if (countryId > 0) payload.countryId = countryId;
  if (stateId   > 0) payload.stateId   = stateId;
  if (cityId    > 0) payload.cityId    = cityId;

  return payload;
};

const addressDedupKey = (addr: any) =>
  normalizeAddress(
    `${addr?.address ?? ''} ${addr?.city?.name ?? ''} ${addr?.zipCode ?? ''}`,
  );

const fetchAddressSuggestions = async (
  input: string,
): Promise<GoogleAddressPrediction[]> => {
  const trimmedInput = input.trim();
  if (!trimmedInput) return [];

  try {
    const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
      trimmedInput,
    )}&types=address&components=country:ca&key=${GOOGLE_MAPS_API_KEY}`;
    const response = await fetch(url);
    if (!response.ok) return [];

    const payload = (await response.json()) as {
      status: string;
      predictions?: GoogleAddressPrediction[];
    };
    if (payload.status !== 'OK') return [];
    return payload.predictions ?? [];
  } catch {
    return [];
  }
};

const fetchPlacePostalCode = async (placeId: string): Promise<string> => {
  try {
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(
      placeId,
    )}&fields=address_components&key=${GOOGLE_MAPS_API_KEY}`;
    const response = await fetch(url);
    if (!response.ok) return '';

    const payload = (await response.json()) as {
      status: string;
      result?: {
        address_components?: { types: string[]; long_name: string }[];
      };
    };
    if (payload.status !== 'OK') return '';
    const postalComponent = payload.result?.address_components?.find((c) =>
      c.types.includes('postal_code'),
    );
    return postalComponent?.long_name ?? '';
  } catch {
    return '';
  }
};

const AddressModal: React.FC<AddressModalProps> = ({
  onClose,
  initialAddress = '',
}) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [zip, setZip] = useState('');
  const [formErrors, setFormErrors] = useState<{
    addressLine1?: string;
    zip?: string;
  }>({});
  const deliveryNotes = useAppSelector((state) => state.cart.deliveryNotes);
  const [notes, setNotes] = useState(deliveryNotes ?? '');
  const [addressSuggestions, setAddressSuggestions] = useState<
    GoogleAddressPrediction[]
  >([]);
  const [showAddressSuggestions, setShowAddressSuggestions] = useState(false);
  const [isAddressSearching, setIsAddressSearching] = useState(false);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [pendingAddress, setPendingAddress] = useState<string | null>(null);
  const [storeLocation, setStoreLocation] = useState<{
    countryId: number;
    stateId: number;
    cityId: number;
    country: { id: number; name: string };
    state: { id: number; name: string };
    city: { id: number; name: string };
  } | null>(null);

  useEffect(() => {
    const loadStoreLocation = async () => {
      try {
        const storeData = await window.app.getFromStorage('store-config');
        const parsed = JSON.parse(storeData);
        const addr = parsed?.addresses?.[0];
        if (addr?.country?.id) {
          setStoreLocation({
            countryId: addr.country.id,
            stateId: addr.state?.id ?? 0,
            cityId: addr.city?.id ?? 0,
            country: addr.country,
            state: addr.state ?? { id: 0, name: '' },
            city: addr.city ?? { id: 0, name: '' },
          });
        }
      } catch {
        // store config unavailable — IDs remain 0
      }
    };
    loadStoreLocation();
  }, []);

  const isNetworkOnline = useContext(NetworkContext);
  const { addressesOptions: addresses } = useAppSelector(
    (state) => state.customer,
  );
  const customer = useAppSelector((state) => state.customer.customer);
  const [fetchCustomerById] = useLazyFetchCustomerByIdQuery();
  const [editCustomer] = useEditCustomerMutation();

  // Inputs are add-only; no pre-fill needed.
  useEffect(() => {
    setNotes(deliveryNotes ?? '');
  }, [deliveryNotes]);
  useEffect(() => {
    return () => {
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
      }
    };
  }, []);

  const handleAddressInputChange = (value: string) => {
    setAddressLine1(value);
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
    }
    if (!value.trim()) {
      setAddressSuggestions([]);
      setShowAddressSuggestions(false);
      setIsAddressSearching(false);
      return;
    }
    if (!isNetworkOnline) {
      setAddressSuggestions([]);
      setShowAddressSuggestions(false);
      setIsAddressSearching(false);
      return;
    }
    setIsAddressSearching(true);
    searchTimerRef.current = setTimeout(async () => {
      const suggestions = await fetchAddressSuggestions(value);
      setAddressSuggestions(suggestions);
      setShowAddressSuggestions(true);
      setIsAddressSearching(false);
    }, 350);
  };

  const handleAdd = async () => {
    if (isSaving) return;

    // Validate required fields
    const errors: { addressLine1?: string; zip?: string } = {};
    if (!addressLine1.trim())
      errors.addressLine1 = 'Address line 1 is required';
    if (!zip.trim()) errors.zip = 'ZIP / postal code is required';
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});

    setIsSaving(true);
    try {
      const trimmed = joinAddressLines(addressLine1, addressLine2).trim();
      if (trimmed) {
        const normalizedIncoming = normalizeAddress(trimmed);
        const existsInSavedAddresses = (addresses ?? []).some((addr: any) => {
          const withCity = joinAddressLines(
            formatAddressForDisplay(addr?.address ?? '').line1,
            [
              formatAddressForDisplay(addr?.address ?? '').line2,
              addr?.city?.name,
            ]
              .filter(Boolean)
              .join(', '),
          );
          return normalizeAddress(withCity) === normalizedIncoming;
        });

        // Resolve customer numeric id: prefer customer.id, then entityId from addresses, then recordId lookup
        const resolvedCustomerNumericId =
          Number(customer?.customerId ?? 0) > 0
            ? Number(customer.customerId)
            : Number(addresses?.[0]?.entityId ?? 0);

        if (
          !existsInSavedAddresses &&
          (resolvedCustomerNumericId > 0 || customer?.recordId)
        ) {
          try {
            let customerDetails: any = null;
            if (resolvedCustomerNumericId > 0) {
              customerDetails = await fetchCustomerById(
                resolvedCustomerNumericId,
              ).unwrap();
            } else if (customer?.recordId) {
              const byRecordRef = dispatch(
                customerApi.endpoints.fetchCustomerByRecordId.initiate(
                  { id: customer.recordId },
                  { forceRefetch: true },
                ),
              );
              customerDetails = await byRecordRef.unwrap();
              byRecordRef.unsubscribe();
            }
            if (!customerDetails) {
              throw new Error(
                'Customer details not available for address update',
              );
            }
            const fetchedAddresses = customerDetails?.customerAddresses ?? [];
            const oldAddresses = addresses ?? [];
            // If local state has addresses, merge with fetched to preserve all.
            // If local state is empty (first address being added), don't pull in
            // stale server-side addresses — start fresh with just the new one.
            let existingAddresses: any[];
            if (oldAddresses.length > 0) {
              const mergedAddressMap = new Map<string, any>();
              [...oldAddresses, ...fetchedAddresses].forEach((addr: any) => {
                const key = addressDedupKey(addr);
                if (!key) return;
                if (!mergedAddressMap.has(key)) mergedAddressMap.set(key, addr);
              });
              existingAddresses = Array.from(mergedAddressMap.values());
            } else {
              existingAddresses = [];
            }
            const defaultAddress =
              existingAddresses.find(
                (a: any) =>
                  Number(a?.countryId ?? a?.country?.id ?? 0) > 0 &&
                  Number(a?.stateId ?? a?.state?.id ?? 0) > 0 &&
                  Number(a?.cityId ?? a?.city?.id ?? 0) > 0,
              ) ??
              existingAddresses[0] ??
              customerDetails?.customerAddresses?.[0] ??
              {};

            const resolvedCountryId =
              (defaultAddress?.countryId ?? defaultAddress?.country?.id ?? 0) ||
              (storeLocation?.countryId ?? 0);
            const resolvedStateId =
              (defaultAddress?.stateId ?? defaultAddress?.state?.id ?? 0) ||
              (storeLocation?.stateId ?? 0);
            const resolvedCityId =
              (defaultAddress?.cityId ?? defaultAddress?.city?.id ?? 0) ||
              (storeLocation?.cityId ?? 0);
            const resolvedCountry = (defaultAddress?.country?.id
              ? defaultAddress.country
              : null) ??
              storeLocation?.country ?? { id: 0, name: '' };
            const resolvedState = (defaultAddress?.state?.id
              ? defaultAddress.state
              : null) ??
              storeLocation?.state ?? { id: 0, name: '' };
            const resolvedCity = (defaultAddress?.city?.id
              ? defaultAddress.city
              : null) ??
              storeLocation?.city ?? { id: 0, name: '' };

            const newAddressPayload = {
              id: 0,
              address: trimmed,
              contactNumber:
                customerDetails?.phoneNumber || customer?.phoneNumber || '',
              email: customerDetails?.email || customer?.email || '',
              countryId: resolvedCountryId,
              stateId: resolvedStateId,
              cityId: resolvedCityId,
              zipCode: zip.trim(),
              entityId:
                defaultAddress?.entityId ??
                String(
                  customerDetails?.id ?? resolvedCustomerNumericId ?? '',
                ) ??
                '',
              entityType: defaultAddress?.entityType ?? 2,
              country: resolvedCountry,
              state: resolvedState,
              city: resolvedCity,
            };

            const finalAddresses = [...existingAddresses, newAddressPayload];
            const finalMap = new Map<string, any>();
            finalAddresses.forEach((addr: any) => {
              const key = addressDedupKey(addr);
              if (!key) return;
              // keep latest instance (new payload wins for same key)
              finalMap.set(key, addr);
            });

            await editCustomer({
              id: customerDetails?.id ?? resolvedCustomerNumericId,
              firstName: customerDetails?.firstName ?? '',
              lastName: customerDetails?.lastName ?? '',
              // Keep edit payload aligned with AddCustomer flow.
              code: '',
              phoneNumber: customerDetails?.phoneNumber ?? '',
              secondaryPhoneNumber: customerDetails?.secondaryPhoneNumber ?? '',
              email: customerDetails?.email ?? '',
              dob: customerDetails?.dob ?? '',
              isActive:
                typeof customerDetails?.isActive === 'boolean'
                  ? customerDetails.isActive
                  : true,
              title: customerDetails?.title ?? '',
              customerAddress: Array.from(finalMap.values()).map((addr: any) =>
                toCustomerAddressPayload(addr),
              ),
            }).unwrap();
            // Update Redux address list immediately with the new address.
            dispatch(
              setAddressesOptions([newAddressPayload, ...(addresses ?? [])]),
            );
            // Trigger paginated refetch + local reseed flow in Footer.
            dispatch(changeRefetch(true));
          } catch {
            // Keep UI responsive even if network/update fails.
          }
        }
        // Address saved to backend; let the choice panel handle the Redux dispatch.
      }
      dispatch(setDeliveryNotes(notes?.trim() ?? ''));
      setAddressLine1('');
      setAddressLine2('');
      setZip('');
      setFormErrors({});
      if (trimmed) {
        dispatch(setCustomerAddress(trimmed));
      }
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const onSelectAddress = (address: string) => {
    dispatch(setCustomerAddress(address));
    dispatch(setDeliveryNotes(notes?.trim() ?? ''));
    onClose();
  };

  const effectiveAddress = pendingAddress ?? customer?.address ?? '';
  const selectedLine1 = normalizeAddress(
    splitAddressLines(effectiveAddress).line1,
  );
  const isSelected = (addr: any) =>
    selectedLine1 !== '' &&
    normalizeAddress(splitAddressLines(addr?.address ?? '').line1) ===
      selectedLine1;

  const sortedAddresses = [...(addresses ?? [])].sort((a, b) => {
    if (isSelected(a) && !isSelected(b)) return -1;
    if (!isSelected(a) && isSelected(b)) return 1;
    return 0;
  });

  return (
    // Fixed overlay with high z-index to appear above header
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black bg-opacity-50"
      style={{ zIndex: 9999 }}
    >
      {/* Modal content with its own stacking context */}
      <div
        className="bg-white rounded-2xl shadow-lg p-6 w-full max-w-2xl max-h-[92vh] overflow-y-auto relative"
        style={{ zIndex: 9999 }}
      >
        <h2 className="text-xl font-bold mb-4">Select Address</h2>

        {/* Address List — 2-column grid */}
        <div className="grid grid-cols-2 gap-3 max-h-72 overflow-y-auto mb-4 pr-1">
          {sortedAddresses.map((address, index) => {
            const active = isSelected(address);
            return (
              <div
                key={address?.id ?? index}
                className={`p-3 border rounded-xl cursor-pointer flex flex-col justify-between transition ${
                  active
                    ? 'border-green-500 bg-green-50'
                    : 'hover:bg-gray-100 border-gray-200'
                }`}
                onClick={() => {
                  const parsed = formatAddressForDisplay(address.address);
                  const line2WithCity = [parsed.line2, address?.city?.name]
                    .filter(Boolean)
                    .join(', ');
                  onSelectAddress(
                    joinAddressLines(parsed.line1, line2WithCity),
                  );
                }}
              >
                <div className="flex items-start gap-2 min-w-0">
                  {active && (
                    <span className="mt-0.5 flex-shrink-0 h-4 w-4 rounded-full bg-green-500 flex items-center justify-center">
                      <svg
                        className="h-2.5 w-2.5 text-white"
                        viewBox="0 0 12 12"
                        fill="none"
                      >
                        <path
                          d="M2 6l3 3 5-5"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  )}
                  <div className="min-w-0">
                    <p
                      className={`font-semibold text-sm leading-snug ${active ? 'text-green-700' : ''}`}
                    >
                      {formatAddressForDisplay(address.address).line1 || '-'}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {[
                        formatAddressForDisplay(address.address).line2,
                        address?.city?.name,
                      ]
                        .filter(Boolean)
                        .join(', ') || '-'}
                    </p>
                  </div>
                </div>
                {!active && (
                  <button className="mt-2 self-start px-3 py-1 bg-blue-500 text-white rounded-lg text-xs">
                    Select
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Add address */}
        <div className="border-t pt-4">
          <p className="font-semibold mb-2">Add address</p>

          <div className="grid grid-cols-2 gap-3 mb-1">
            {/* Address line 1 — full width */}
            <div className="relative col-span-2">
              <input
                placeholder="Address line 1 *"
                value={addressLine1}
                onChange={(e) => {
                  handleAddressInputChange(e.target.value);
                  if (e.target.value.trim())
                    setFormErrors((prev) => ({
                      ...prev,
                      addressLine1: undefined,
                    }));
                }}
                onFocus={() => {
                  if (addressSuggestions.length > 0)
                    setShowAddressSuggestions(true);
                }}
                onBlur={() =>
                  setTimeout(() => setShowAddressSuggestions(false), 150)
                }
                className={`w-full rounded-lg border p-2 text-sm ${
                  formErrors.addressLine1
                    ? 'border-red-500 ring-1 ring-red-500/30'
                    : ''
                }`}
              />
              {showAddressSuggestions &&
                (addressSuggestions.length > 0 || isAddressSearching) && (
                  <div className="absolute top-full left-0 right-0 z-20 mt-1 max-h-52 overflow-auto rounded-lg border border-gray-200 bg-white shadow-xl">
                    {isAddressSearching && (
                      <div className="px-3 py-2 text-sm text-gray-500">
                        Searching address...
                      </div>
                    )}
                    {!isAddressSearching &&
                      addressSuggestions.map((suggestion) => (
                        <button
                          key={suggestion.place_id}
                          type="button"
                          className="w-full border-b border-gray-100 px-3 py-2 text-left text-sm hover:bg-gray-50"
                          onClick={async () => {
                            setAddressLine1(suggestion.description);
                            setAddressSuggestions([]);
                            setShowAddressSuggestions(false);
                            setFormErrors((prev) => ({
                              ...prev,
                              addressLine1: undefined,
                            }));
                            const postalCode = await fetchPlacePostalCode(
                              suggestion.place_id,
                            );
                            if (postalCode) {
                              setZip(postalCode);
                              setFormErrors((prev) => ({
                                ...prev,
                                zip: undefined,
                              }));
                            }
                          }}
                        >
                          {suggestion.description}
                        </button>
                      ))}
                  </div>
                )}
              {formErrors.addressLine1 && (
                <p className="mt-1 text-xs text-red-600">
                  {formErrors.addressLine1}
                </p>
              )}
            </div>

            {/* Address line 2 — left half */}
            <div>
              <input
                placeholder="Address line 2 (optional)"
                value={addressLine2}
                onChange={(e) => setAddressLine2(e.target.value)}
                className="w-full rounded-lg border p-2 text-sm"
              />
            </div>

            {/* ZIP — right half */}
            <div>
              <input
                placeholder="ZIP / Postal code *"
                value={zip}
                onChange={(e) => {
                  setZip(e.target.value);
                  if (e.target.value.trim())
                    setFormErrors((prev) => ({ ...prev, zip: undefined }));
                }}
                className={`w-full rounded-lg border p-2 text-sm ${
                  formErrors.zip ? 'border-red-500 ring-1 ring-red-500/30' : ''
                }`}
              />
              {formErrors.zip && (
                <p className="mt-1 text-xs text-red-600">{formErrors.zip}</p>
              )}
            </div>
          </div>
          {!isNetworkOnline && (
            <p className="mb-2 text-sm text-amber-700">
              You are offline. Address suggestions are unavailable.
            </p>
          )}
          <p className="font-semibold mb-2">Delivery notes</p>
          <textarea
            placeholder="Any delivery instructions for rider..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full border p-2 rounded-lg mb-2 min-h-[70px]"
          />
          <button
            onClick={handleAdd}
            disabled={isSaving}
            className={`w-full py-2 text-white rounded-lg ${
              isSaving
                ? 'bg-primary/70 cursor-not-allowed'
                : 'bg-primary hover:bg-blue-500'
            }`}
          >
            {isSaving ? 'Saving...' : 'Save address'}
          </button>
        </div>

        {/* Close */}
        <div className="mt-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-300 rounded-lg hover:bg-gray-400"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddressModal;
