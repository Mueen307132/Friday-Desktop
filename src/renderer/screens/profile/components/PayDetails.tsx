/* eslint-disable react/jsx-props-no-spreading */
import {
  FieldErrors,
  UseFormRegister,
  UseFormSetValue,
  UseFormWatch,
} from 'react-hook-form';
import SectionHeading from 'renderer/components/SectionHeading';
import { STRINGS } from 'utils/language/en';
import TextInput from 'renderer/components/TextInput';
import Dropdown from 'renderer/components/Dropdown';
import { FIELDS } from 'utils/helper/types.helper';
import { useAppSelector } from 'renderer/hooks/useRedux';

const PAY_TYPE_OPTIONS = [
  {
    name: 'Hourly',
    id: 0,
  },
  {
    name: 'Salary',
    id: 1,
  },
];

const PAY_DETAIL_OPTIONS = [
  {
    name: 'Weekly',
    id: 0,
  },
  {
    name: 'Monthly',
    id: 1,
  },
];

function Pay({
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

  return (
    <div
      className={`grid ${isEdited ? 'grid-cols-1 2xl:grid-cols-2' : 'grid-cols-2 2xl:grid-cols-3'} border-t-4 border-white `}
    >
      <div
        className={`col-span-2 px-20 p-8 relative ${isEdited ? 'px-28 min-[1320px]:px-18 min-[1420px]:px-28 ' : 'px-20'}`}
      >
        <SectionHeading text="Pay" />
        <div
          className={`grid ${isEdited ? 'grid-cols-1 min-[1320px]:grid-cols-2' : 'grid-cols-2'}`}
        >
          <Dropdown
            label={STRINGS.payType}
            options={PAY_TYPE_OPTIONS || []}
            onChange={(val) => {
              setValue('payType', val);
            }}
            defaultValue={watch('payType')}
            error={errors?.payType?.message}
          />
          {Number(watch('payType')) === 1 ? (
            <>
              <TextInput
                label={STRINGS.annualSalary}
                {...register('annualSalary', { required: true })}
                error={errors?.annualSalary?.message}
              />
              <Dropdown
                label={STRINGS.payDetail}
                options={PAY_DETAIL_OPTIONS || []}
                onChange={(val) => {
                  setValue('payDetail', val);
                }}
                defaultValue={watch('payDetail')}
                error={errors?.payDetail?.message}
              />
              {Number(watch('payDetail')) === 0 ? (
                <TextInput
                  label={STRINGS.weeklySalary}
                  {...register('weeklySalary', { required: true })}
                  error={errors?.weeklySalary?.message}
                />
              ) : (
                <TextInput
                  label={STRINGS.monthlySalary}
                  {...register('monthlySalary', { required: true })}
                  error={errors?.monthlySalary?.message}
                />
              )}
              <TextInput
                label={STRINGS.hours}
                {...register('totalHours', { required: true })}
                error={errors?.totalHours?.message}
              />
            </>
          ) : (
            <>
              <TextInput
                label="Hourly Rate"
                {...register('hourlyRate', { required: true })}
                error={errors?.hourlyRate?.message}
              />
              <TextInput
                label={STRINGS.hours}
                {...register('totalHours', { required: true })}
                error={errors?.totalHours?.message}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Pay;
