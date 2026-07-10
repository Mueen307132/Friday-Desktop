/* eslint-disable react/jsx-props-no-spreading */
import SectionHeading from 'renderer/components/SectionHeading';
import {
  FieldErrors,
  UseFormRegister,
  UseFormSetValue,
  UseFormWatch,
} from 'react-hook-form';
import Dropdown from 'renderer/components/Dropdown';
import { STRINGS } from 'utils/language/en';
import TextInput from 'renderer/components/TextInput';
import PhoneInput from 'react-phone-number-input';
import SelectInput from 'renderer/components/Select';
import { FIELDS } from 'utils/helper/types.helper';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { angleBlack } from 'utils/icons';
import { useStoresLookUpQuery } from '../employee.api';
import { setEmployeeEditMode } from '../employee.slice';

const EMPLOYEE_TYPE_OPTIONS = [
  {
    name: 'Head Office Employee',
    id: 0,
  },
  {
    name: 'Store Employee',
    id: 1,
  },
];
const EMPLOYEE_TITLE_OPTIONS = [
  {
    name: 'Mr.',
    id: 1,
  },
  {
    name: 'Mrs.',
    id: 2,
  },
  {
    name: 'Miss.',
    id: 3,
  },
];
function PersonalInformation({
  register,
  setValue,
  watch,
  errors,
}: {
  register: UseFormRegister<FIELDS>;
  setValue: UseFormSetValue<FIELDS>;
  watch: UseFormWatch<FIELDS>;
  errors: FieldErrors<FIELDS>;
}) {
  const isEdited = useAppSelector((state) => state.employee.employeeEdited);
  const dispatch = useAppDispatch();
  const { data: storesOptions } = useStoresLookUpQuery({});
  return (
    <div
      className={`grid ${isEdited ? 'grid-cols-2' : 'grid-cols-2 2xl:grid-cols-3'}`}
    >
      <div
        className={`col-span-2 px-20 py-8 relative ${isEdited ? 'px-28 min-[1320px]:px-18 min-[1420px]:px-28 ' : 'px-20'}`}
      >
        {isEdited && (
          <div
            onClick={() => {
              dispatch(setEmployeeEditMode(false));
            }}
            aria-hidden
            className="cursor-pointer absolute left-6 top-6"
          >
            <img src={angleBlack} alt="arrow-back" />
          </div>
        )}

        <SectionHeading text="Personal Information" />
        <div
          className={`grid ${isEdited ? 'grid-cols-1 min-[1320px]:grid-cols-2' : 'grid-cols-2'}`}
        >
          <Dropdown
            label={STRINGS.employeeType}
            options={EMPLOYEE_TYPE_OPTIONS}
            onChange={(val) => {
              setValue('type', val);
            }}
            defaultValue={watch('type')}
            error={errors?.type?.message}
          />
          <Dropdown
            label={STRINGS.title}
            options={EMPLOYEE_TITLE_OPTIONS}
            onChange={(val) => {
              setValue('title', val);
            }}
            defaultValue={Number(watch('title'))}
            error={errors?.title?.message}
          />
          <TextInput
            label={STRINGS.firstName}
            {...register('name')}
            error={errors?.name?.message}
          />
          <TextInput
            label={STRINGS.lastName}
            {...register('surName')}
            error={errors?.surName?.message}
          />
          <div className="flex h-[45px] w-[400px] items-center my-2">
            <div className="w-[30%]">
              <label htmlFor="input-label" className="text-sm font-semibold">
                {STRINGS.mobileNumber}
              </label>
            </div>
            <PhoneInput
              className={`bg-white h-[45px] w-[70%] px-2 `}
              onChange={(val: any) => {
                setValue('phoneNumber', val);
              }}
              defaultCountry="PK"
              value={watch('phoneNumber')}
              numberInputProps={{
                placeholder: '999 999 9999',
                className: 'focus:outline-none focus-visible:outline-none',
              }}
              error={errors?.phoneNumber?.message}
            />
          </div>
          <TextInput
            label={STRINGS.email}
            {...register('email')}
            error={errors?.email?.message}
          />
          <TextInput
            label={STRINGS.address}
            {...register('address')}
            error={errors?.address?.message}
          />
          <SelectInput
            isMulti
            label="Stores"
            value={watch('stores')}
            options={storesOptions || []}
            onChange={(props: { id: number; name: string }[]) => {
              const storeIds: number[] = [];
              const payload = [...(props || [])]?.map(
                (item: { id: number; name: string }) => {
                  storeIds.push(item?.id);
                  return {
                    ...item,
                    storeId: item?.id,
                  };
                },
              );
              setValue('stores', payload);
              setValue('storeIds', storeIds);
            }}
            error={errors?.stores?.message}
          />
          <TextInput
            label={STRINGS.hiring}
            type="date"
            {...register('hiringDate')}
            error={errors?.hiringDate?.message}
          />
          <TextInput
            label={STRINGS.nic}
            {...register('nic')}
            error={errors?.nic?.message}
          />
        </div>
      </div>
    </div>
  );
}

export default PersonalInformation;
