/* eslint-disable react/jsx-props-no-spreading */
import { STRINGS } from 'utils/language/en';
import TextInput from 'renderer/components/TextInput';
import Dropdown from 'renderer/components/Dropdown';
import {
  FieldErrors,
  UseFormRegister,
  UseFormSetValue,
  UseFormWatch,
  useForm,
} from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { useLocation, useNavigate } from 'react-router-dom';
import CustomerTabHeader from './components/CustomerTabHeader';
import CustomerValidationSchema from './CustomerValidation';
import {
  useFetchCitiesQuery,
  useFetchCountriesQuery,
  useFetchStatesQuery,
} from './address.api';
import {
  useAddCustomerMutation,
  useEditCustomerMutation,
  useLazyFetchCustomerByIdQuery,
} from './customer.api';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import {
  changeRefetch,
  setAddressesOptions,
  setCustomer,
  setTempPhoneNumber,
} from './customer.slice';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import { NetworkContext } from 'renderer/lib/context/NetworkInfoContext';

type FORM_FILEDS = {
  firstName: string;
  lastName: string;
  mobileNumber: string;
  otherNumber: string;
  email: string;
  specialInstruction: string;
  addresses: {
    id?: number;
    street: string;
    streetLine1?: string;
    streetLine2?: string;
    zip: string;
    country: number;
    state: number;
    city: number;
    address?: string;
    entityId?: string;
    entityType?: number;
    countryObj?: { id: number; name: string };
    stateObj?: { id: number; name: string };
    cityObj?: { id: number; name: string };
  }[];
};

import PhoneInput from 'react-phone-number-input';
import 'react-phone-number-input/style.css';

type GoogleAddressPrediction = {
  place_id: string;
  description: string;
};

const GOOGLE_MAPS_API_KEY = 'AIzaSyAh6x9Pfa602laq4ee664QEqoY8C-G4LFg';
const ADDRESS_LINE_SEPARATOR = ' ||#ADDR2#|| ';

const splitStreetAddress = (fullAddress: string) => {
  if (!fullAddress) return { line1: '', line2: '' };
  const [line1, ...rest] = fullAddress.split(ADDRESS_LINE_SEPARATOR);
  return {
    line1: line1?.trim() ?? '',
    line2: rest.join(ADDRESS_LINE_SEPARATOR).trim(),
  };
};

const joinStreetAddress = (line1: string, line2: string) => {
  const trimmedLine1 = line1.trim();
  const trimmedLine2 = line2.trim();
  if (!trimmedLine1) return trimmedLine2;
  if (!trimmedLine2) return trimmedLine1;
  return `${trimmedLine1}${ADDRESS_LINE_SEPARATOR}${trimmedLine2}`;
};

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

function PersonalInformation({
  register,
  errors,
  setValue,
  watch,
  setKeyBoardType,
  setField,
}: {
  register: UseFormRegister<FORM_FILEDS>;
  errors: FieldErrors<FORM_FILEDS>;
  setValue: UseFormSetValue<FORM_FILEDS>;
  watch: UseFormWatch<FORM_FILEDS>;
  setKeyBoardType: any;
  setField: any;
}) {
  const onPhoneNumberChange = (key: any, value: any) => {
    setValue(key, value, { shouldValidate: true }); // trigger validation
  };

  const { virtualkeyBoard } = useAppSelector(
    (state) => state.store.internalSetting,
  );
  const { store } = useAppSelector((state) => state.store);

  useEffect(() => {
    document.getElementById('focus-me')?.focus();
    if (virtualkeyBoard) {
      window.app.enableKeyboard();
    }
  }, []);

  return (
    <section className="px-3 py-3 sm:px-4 sm:py-3 lg:px-6">
      <div className="mx-auto max-w-5xl rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 border-b border-gray-200 pb-2 text-sm font-semibold uppercase tracking-wide text-gray-800">
          {STRINGS.personalInformation}
        </h2>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-3">
          <div className="min-w-0">
            <TextInput
              custom
              label={STRINGS.firstName}
              required
              id="focus-me"
              {...register('firstName', { required: 'First name is required' })}
              error={errors?.firstName?.message}
            />
          </div>
          <div className="min-w-0">
            <TextInput
              custom
              label={STRINGS.lastName}
              {...register('lastName')}
              error={errors?.lastName?.message}
            />
          </div>
          <div className="min-w-0">
            <TextInput
              label={STRINGS.email}
              {...register('email')}
              error={errors?.email?.message}
              custom
            />
          </div>
          <div className="min-w-0 md:col-span-2">
            <TextInput
              custom
              label={STRINGS.specialInstruction}
              {...register('specialInstruction')}
            />
          </div>
          <div className="min-w-0 md:col-span-1">
            <label
              htmlFor="mobileNumber"
              className="mb-1 block text-sm font-semibold text-gray-800"
            >
              {STRINGS.mobileNumber}
              <span className="text-red-500" aria-hidden>
                {' '}
                *
              </span>
            </label>
            <div
              className={`w-full max-w-[280px] overflow-hidden rounded-lg border bg-white transition-shadow ${
                errors?.mobileNumber
                  ? 'border-red-500 ring-1 ring-red-500/30'
                  : 'border-gray-200 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20'
              }`}
            >
              <PhoneInput
                id="mobileNumber"
                className="w-full !border-0 !bg-transparent px-2 py-2 [&_input]:h-9 [&_input]:text-base [&_input]:outline-none"
                onChange={(val) => onPhoneNumberChange('mobileNumber', val)}
                defaultCountry={
                  store?.address[0][0]?.country === 'Pakistan' ? 'PK' : 'CA'
                }
                value={watch('mobileNumber')}
                numberInputProps={{
                  placeholder: '999 999 9999',
                  className: 'focus:outline-none focus-visible:outline-none',
                }}
                onClick={() => {
                  if (virtualkeyBoard) {
                    window.app.enableKeyboard();
                  }
                }}
              />
            </div>
            {errors?.mobileNumber && (
              <p className="mt-1.5 text-sm text-red-600">
                {errors.mobileNumber.message as string}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function AddressComponent({
  register,
  addressErrors,
  index,
  addressCount,
  countries,
  onRemoveAddress,
  setValue,
  watch,
  setKeyBoardType,
  setField,
}: {
  register: UseFormRegister<FORM_FILEDS>;
  addressErrors: any;
  index: number;
  addressCount: number;
  setValue: UseFormSetValue<FORM_FILEDS>;
  countries: { id: number; name: string }[];
  onRemoveAddress: () => void;
  watch: UseFormWatch<FORM_FILEDS>;
  setKeyBoardType: any;
  setField: any;
}) {
  const { virtualkeyBoard } = useAppSelector(
    (state) => state.store.internalSetting,
  );
  const isNetworkOnline = useContext(NetworkContext);
  useEffect(() => {
    const getVal = async () => {
      const storeData = await window.app.getFromStorage('store-config');
      const addresses = JSON.parse(storeData)?.addresses;
      setValue(`addresses.${index}.country`, addresses[0]?.country.id);
      setValue(`addresses.${index}.state`, addresses[0]?.state.id);
      setValue(`addresses.${index}.city`, addresses[0]?.city.id);
      setValue(`addresses.${index}.countryObj`, addresses[0]?.country);
      setValue(`addresses.${index}.stateObj`, addresses[0]?.state);
      setValue(`addresses.${index}.cityObj`, addresses[0]?.city);
    };
    if (!watch(`addresses.${index}.country`)) {
      getVal();
    }
  }, []);
  const { data: STATES } = useFetchStatesQuery(
    watch(`addresses.${index}.country`),
    {
      skip: !watch(`addresses.${index}.country`),
    },
  );

  const { data: CITIES } = useFetchCitiesQuery(
    watch(`addresses.${index}.state`),
    {
      skip: !watch(`addresses.${index}.state`),
    },
  );
  const [addressSuggestions, setAddressSuggestions] = useState<
    GoogleAddressPrediction[]
  >([]);
  const [showAddressSuggestions, setShowAddressSuggestions] = useState(false);
  const [isAddressSearching, setIsAddressSearching] = useState(false);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
      }
    };
  }, []);

  const handleStreetChange = (value: string) => {
    const line2 = watch(`addresses.${index}.streetLine2`) || '';
    setValue(`addresses.${index}.streetLine1`, value, { shouldValidate: true });
    setValue(`addresses.${index}.street`, joinStreetAddress(value, line2), {
      shouldValidate: true,
    });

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

  const onSelectSuggestion = async (placeId: string, description: string) => {
    const line2 = watch(`addresses.${index}.streetLine2`) || '';
    setValue(`addresses.${index}.streetLine1`, description, {
      shouldValidate: true,
    });
    setValue(
      `addresses.${index}.street`,
      joinStreetAddress(description, line2),
      { shouldValidate: true },
    );
    setAddressSuggestions([]);
    setShowAddressSuggestions(false);

    const postalCode = await fetchPlacePostalCode(placeId);
    if (postalCode) {
      setValue(`addresses.${index}.zip`, postalCode, { shouldValidate: true });
    }
  };

  const handleLine2Change = (value: string) => {
    const line1 = watch(`addresses.${index}.streetLine1`) || '';
    setValue(`addresses.${index}.streetLine2`, value, { shouldValidate: true });
    setValue(`addresses.${index}.street`, joinStreetAddress(line1, value), {
      shouldValidate: true,
    });
  };

  const inputBase =
    'h-10 w-full rounded-lg border px-2.5 text-sm text-gray-900 placeholder:text-gray-400 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20';

  return (
    <section
      className={`relative px-3 py-3 sm:px-4 sm:py-3 lg:px-6 ${
        index > 0 ? 'border-t border-gray-200' : ''
      }`}
    >
      <div className="mx-auto max-w-5xl rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2 border-b border-gray-200 pb-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-800">
            {addressCount > 1
              ? `${STRINGS.address} ${index + 1}`
              : STRINGS.address}
          </h2>
          <button
            type="button"
            className="shrink-0 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-gray-700 shadow-sm transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
            onClick={onRemoveAddress}
          >
            {STRINGS.remove}
          </button>
        </div>

        <div className="mt-3">
          <div className="relative min-w-0 space-y-2.5">
            <div>
              <label
                htmlFor={`street-${index}`}
                className="mb-1 block text-sm font-semibold text-gray-800"
              >
                {STRINGS.addressLine1}
              </label>
              <div className="relative">
                <input
                  id={`street-${index}`}
                  {...register(`addresses.${index}.streetLine1`)}
                  value={watch(`addresses.${index}.streetLine1`) || ''}
                  placeholder="Street number and name"
                  className={`${inputBase} ${
                    addressErrors?.streetLine1?.message ||
                    addressErrors?.street?.message
                      ? 'border-red-500 ring-1 ring-red-500/30'
                      : 'border-gray-200'
                  }`}
                  onChange={(e) => handleStreetChange(e.target.value)}
                  onClick={async () => {
                    if (virtualkeyBoard) {
                      await window.app.enableKeyboard();
                    }
                    if (addressSuggestions.length > 0) {
                      setShowAddressSuggestions(true);
                    }
                  }}
                  onFocus={() => {
                    if (addressSuggestions.length > 0) {
                      setShowAddressSuggestions(true);
                    }
                  }}
                  onBlur={() => {
                    setTimeout(() => setShowAddressSuggestions(false), 150);
                  }}
                  autoComplete="off"
                />
                {addressErrors?.streetLine1?.message ? (
                  <p className="mt-1 text-sm text-red-600">
                    {addressErrors.streetLine1.message as string}
                  </p>
                ) : null}
                {showAddressSuggestions &&
                  (addressSuggestions.length > 0 || isAddressSearching) && (
                    <div className="absolute bottom-full left-0 z-30 mb-2 max-h-[52vh] w-full overflow-auto rounded-lg border border-gray-200 bg-white shadow-xl">
                      {isAddressSearching && (
                        <div className="w-full px-4 py-3 text-left text-sm text-gray-500">
                          Searching address…
                        </div>
                      )}
                      {!isAddressSearching &&
                        addressSuggestions.map((suggestion) => (
                          <button
                            key={suggestion.place_id}
                            type="button"
                            className="w-full border-b border-gray-100 px-4 py-3 text-left text-sm last:border-b-0 hover:bg-gray-50"
                            onClick={() =>
                              onSelectSuggestion(
                                suggestion.place_id,
                                suggestion.description,
                              )
                            }
                          >
                            {suggestion.description}
                          </button>
                        ))}
                    </div>
                  )}
              </div>
            </div>
            <div>
              <label
                htmlFor={`street-line2-${index}`}
                className="mb-1 block text-sm font-semibold text-gray-800"
              >
                {STRINGS.addressLine2Optional}
              </label>
              <input
                id={`street-line2-${index}`}
                {...register(`addresses.${index}.streetLine2`)}
                value={watch(`addresses.${index}.streetLine2`) || ''}
                placeholder="Apartment, suite, unit, buzzer…"
                className={`${inputBase} border-gray-200`}
                onChange={(e) => handleLine2Change(e.target.value)}
                onClick={async () => {
                  if (virtualkeyBoard) {
                    await window.app.enableKeyboard();
                  }
                }}
                autoComplete="off"
              />
            </div>
            {addressErrors?.street?.message &&
            !addressErrors?.streetLine1?.message ? (
              <p className="text-sm text-red-600">
                {addressErrors.street.message}
              </p>
            ) : null}
            {!isNetworkOnline && (
              <p className="text-sm text-amber-700">
                You are offline. Address suggestions are unavailable.
              </p>
            )}
          </div>
        </div>

        <div
          className="mt-1"
          onClick={() => {
            setKeyBoardType('none');
          }}
        >
          {watch(`addresses.${index}.state`) && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 sm:items-start">
              <div className="min-w-0">
                <TextInput
                  custom
                  label={STRINGS.zipPostalCode}
                  {...register(`addresses.${index}.zip`)}
                  error={addressErrors?.zip?.message as string | undefined}
                  onClick={async () => {
                    if (virtualkeyBoard) {
                      await window.app.enableKeyboard();
                    }
                  }}
                />
              </div>
              <div className="min-w-0">
                <Dropdown
                  label={STRINGS.city}
                  labelLayout="block"
                  options={CITIES ?? []}
                  onChange={(city) => {
                    const selected = CITIES?.find((c: any) => c.id === city);
                    setValue(`addresses.${index}.city`, city);
                    setValue(`addresses.${index}.cityObj`, selected || null);
                  }}
                  error={addressErrors?.city?.message}
                  defaultValue={watch(`addresses.${index}.city`)}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function AddCustomer({
  embeddedAsModal,
  onModalComplete,
  onModalCancel,
}: {
  embeddedAsModal?: boolean;
  /** Called after customer is created/updated successfully (embedded mode). */
  onModalComplete?: () => void;
  onModalCancel?: () => void;
} = {}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    unregister,
    watch,
  } = useForm<FORM_FILEDS>({
    resolver: yupResolver(CustomerValidationSchema) as any,
    mode: 'onBlur',
    defaultValues: {
      firstName: '',
      lastName: '',
      otherNumber: '',
      email: '',
      specialInstruction: '',
      mobileNumber: '',
      addresses: [],
    },
  });
  const navigate = useNavigate();
  const { state } = useLocation();
  const [shift, setShift] = useState(false);
  const [keyBoardType, setKeyBoardType] = useState('text');
  const [field, setField] = useState<any>('customerName');
  const { virtualkeyBoard } = useAppSelector(
    (state) => state.store.internalSetting,
  );
  const dispatch = useAppDispatch();
  const [updateCustomer, { isSuccess: updateSuccess, data: updateData }] =
    useEditCustomerMutation();
  const [addCustomer, { isSuccess, isLoading, data: addData }] =
    useAddCustomerMutation();
  const [fetchCustomer, { data: customerData, isSuccess: customerSuccess }] =
    useLazyFetchCustomerByIdQuery();
  const { tempPhoneNumber } = useAppSelector((state) => state.customer);
  const { store } = useAppSelector((state) => state.store);

  const { data: COUNTRIES } = useFetchCountriesQuery('');
  // Start with one default address for new customers; edit mode populates from API
  const [addresses, setAddresses] = useState<string[]>(
    state?.customer ? [] : ['address1'],
  );
  const onAppendNewAddress = () => {
    setAddresses([...addresses, `address${addresses.length + 1}`]);
  };

  useEffect(() => {
    if (state?.customer) {
      fetchCustomer(state.customer.customerId);
    }
  }, []);

  useEffect(() => {
    if (isSuccess || updateSuccess) {
      const buildAddress = (data: any) => {
        const addr = data?.customerAddress?.[0]?.address;
        const city = data?.customerAddress?.[0]?.city?.name;
        if (!addr) return null;
        return [addr, city].filter(Boolean).join(' ');
      };

      const freshAddresses =
        addData?.customerAddress ?? updateData?.customerAddress ?? [];
      dispatch(setAddressesOptions(freshAddresses));

      if (tempPhoneNumber) {
        dispatch(setTempPhoneNumber(''));
        const customer = {
          firstName: addData?.firstName || updateData?.firstName,
          lastName: addData?.lastName || updateData?.lastName || '',
          phoneNumber: addData?.phoneNumber || updateData?.phoneNumber,
          address: buildAddress(addData) ?? buildAddress(updateData) ?? null,
          email: addData?.email || updateData?.email || '',
          recordId: addData?.recordId || updateData?.recordId,
          customerId: addData?.id || updateData?.id,
        };
        dispatch(setCustomer(customer));
        if (embeddedAsModal) {
          onModalComplete?.();
        } else {
          navigate(APP_ROUTES.menuFullPath);
        }
      } else if (embeddedAsModal) {
        const customer = {
          firstName: addData?.firstName || updateData?.firstName,
          lastName: addData?.lastName || updateData?.lastName || '',
          phoneNumber: addData?.phoneNumber || updateData?.phoneNumber,
          address: buildAddress(addData) ?? buildAddress(updateData) ?? null,
          email: addData?.email || updateData?.email || '',
          recordId: addData?.recordId || updateData?.recordId,
          customerId: addData?.id || updateData?.id,
        };
        dispatch(setCustomer(customer));
        onModalComplete?.();
      } else {
        navigate(-1);
      }
    }
  }, [isSuccess, updateSuccess]);

  useEffect(() => {
    if (customerSuccess) {
      setValue('firstName', customerData?.firstName);
      setValue('lastName', customerData?.lastName);
      setValue(
        'mobileNumber',
        customerData?.phoneNumber === null ? '' : customerData?.phoneNumber,
      );
      setValue(
        'otherNumber',
        customerData?.secondaryPhoneNumber === null
          ? ''
          : customerData?.secondaryPhoneNumber,
      );
      setValue(
        'email',
        customerData?.email === null ? '' : customerData?.email,
      );

      const loadAndMapAddresses = async () => {
        let storeAddr: any = null;
        try {
          const storeData = await window.app.getFromStorage('store-config');
          storeAddr = JSON.parse(storeData)?.addresses?.[0];
        } catch {
          // store config unavailable
        }

        const customerAddresses = customerData.customerAddress.map(
          (addr: any) => {
            const parsedStreet = splitStreetAddress(addr?.address || '');
            const countryId = addr?.countryId || storeAddr?.country?.id || 0;
            const stateId = addr?.stateId || storeAddr?.state?.id || 0;
            const cityId = addr?.cityId || storeAddr?.city?.id || 0;
            const countryObj = addr?.country?.id
              ? addr.country
              : storeAddr?.country ?? { id: countryId, name: '' };
            const stateObj = addr?.state?.id
              ? addr.state
              : storeAddr?.state ?? { id: stateId, name: '' };
            const cityObj = addr?.city?.id
              ? addr.city
              : storeAddr?.city ?? { id: cityId, name: '' };
            return {
              country: countryId,
              state: stateId,
              city: cityId,
              zip: addr?.zipCode,
              street: addr?.address,
              streetLine1: parsedStreet.line1,
              streetLine2: parsedStreet.line2,
              entityId:
                addr?.entityId?.toString() ??
                state?.customer?.customerId?.toString(),
              entityType: addr?.entityType ?? 2,
              countryObj,
              stateObj,
              cityObj,
            };
          },
        );
        setValue('addresses', customerAddresses);
        setAddresses(
          customerAddresses.length > 0 ? customerAddresses : ['address1'],
        );
      };
      loadAndMapAddresses();
    } else if (tempPhoneNumber) {
      setValue('mobileNumber', tempPhoneNumber);
    } else {
      setValue(
        'mobileNumber',
        (store?.address as any)?.[0]?.[0]?.country === 'Pakistan'
          ? '+92'
          : '+1',
      );
    }
  }, [customerSuccess]);

  const onRemoveAddress = (index: number) => {
    unregister(`addresses.${index}`);
    const updatedAddressArray = [...addresses];
    updatedAddressArray.splice(index, 1);
    setAddresses(updatedAddressArray);
  };

  const onAddCustomer = async (data: FORM_FILEDS) => {
    const payload = {
      firstName: data.firstName,
      lastName: data.lastName,
      code: '',
      phoneNumber: data.mobileNumber,
      secondaryPhoneNumber: data.otherNumber,
      email: data?.email ?? '',
      dob: '',
      isActive: true,
      title: '',
      customerAddress: (data.addresses ?? [])
        .filter((addr) => addr.street && addr.street.trim() !== '')
        .map((addr) => {
          return {
            id: addr?.id ?? 0,
            address: `${addr.street}`,
            contactNumber: data?.mobileNumber,
            email: data?.email,
            countryId: addr.country,
            stateId: addr.state,
            cityId: addr.city,
            zipCode: addr.zip,
            entityId: addr?.entityId ?? state?.customer?.customerId?.toString(),
            entityType: addr?.entityType ?? 2,
            country: addr?.countryObj ?? { id: addr.country, name: '' },
            state: addr?.stateObj ?? { id: addr.state, name: '' },
            city: addr?.cityObj ?? { id: addr.city, name: '' },
          };
        }),
    };

    if (state?.customer) {
      await updateCustomer({
        id: state?.customer?.customerId,
        ...payload,
      });
    } else {
      await addCustomer(payload);
    }
    dispatch(changeRefetch(true));
  };

  const formBody = (
    <>
      <CustomerTabHeader
        fromAddCustomer
        isLoading={isLoading}
        heading={
          state?.customer ? STRINGS.editCustomer : STRINGS.addNewCustomer
        }
        onBackOverride={embeddedAsModal ? () => onModalCancel?.() : undefined}
      />
      <div
        className={`overflow-auto w-full bg-gray-50/80 px-2 pb-3 pt-1 sm:px-3 ${
          embeddedAsModal ? 'min-h-0 flex-1' : 'h-[91%]'
        }`}
      >
        <PersonalInformation
          register={register}
          errors={errors}
          setValue={setValue}
          watch={watch}
          setKeyBoardType={setKeyBoardType}
          setField={setField}
        />
        {addresses.length === 0 ? (
          <section className="px-3 py-3 sm:px-4 sm:py-3 lg:px-6">
            <div className="mx-auto max-w-5xl">
              <button
                type="button"
                className="w-full rounded-lg border border-dashed border-primary bg-white px-4 py-3 text-sm font-semibold uppercase tracking-wide text-primary shadow-sm transition hover:bg-primary/5"
                onClick={onAppendNewAddress}
              >
                + {STRINGS.addAddress}
              </button>
            </div>
          </section>
        ) : (
          <>
            {addresses.map((_add, index) => {
              const addressErrors = errors.addresses
                ? errors.addresses[index]
                : {};
              return (
                <AddressComponent
                  key={index}
                  addressErrors={addressErrors}
                  addressCount={addresses.length}
                  countries={COUNTRIES?.items ?? []}
                  register={register}
                  setValue={setValue}
                  index={index}
                  onRemoveAddress={() => onRemoveAddress(index)}
                  watch={watch}
                  setKeyBoardType={setKeyBoardType}
                  setField={setField}
                />
              );
            })}
            <div className="mx-auto flex max-w-5xl justify-start px-3 pb-1 sm:px-4 lg:px-6">
              <button
                type="button"
                className="rounded-md border border-primary bg-white px-3 py-2 text-xs font-semibold uppercase tracking-wide text-primary shadow-sm transition hover:bg-primary hover:text-white"
                onClick={onAppendNewAddress}
              >
                {STRINGS.addAnotherAddress}
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );

  if (embeddedAsModal) {
    /** Portal to `document.body` so the overlay is not trapped under `Header` (z-9) by the cart column (`z-[1]` in LeftRightContainer). */
    return createPortal(
      <div
        className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-2 sm:p-3"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex h-[calc(100vh-40px)] w-full max-w-[100vw] flex-col overflow-hidden rounded-lg bg-white shadow-xl sm:h-[calc(100vh-50px)]">
          <form
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
            onSubmit={handleSubmit(onAddCustomer)}
          >
            {formBody}
          </form>
        </div>
      </div>,
      document.body,
    );
  }

  return (
    <form className="h-full" onSubmit={handleSubmit(onAddCustomer)}>
      {formBody}
    </form>
  );
}
export default AddCustomer;
