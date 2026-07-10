/* eslint-disable import/no-cycle */
/* eslint-disable react/jsx-props-no-spreading */
import { STRINGS } from 'utils/language/en';
import SectionHeading from 'renderer/components/SectionHeading';
import Dropdown from 'renderer/components/Dropdown';
import { yupResolver } from '@hookform/resolvers/yup';
import {
  FieldErrors,
  UseFormSetValue,
  UseFormWatch,
  useForm,
} from 'react-hook-form';
import { useAppSelector } from 'renderer/hooks/useRedux';
import Loader from 'renderer/components/Loader';
import { useEffect } from 'react';
import moment from 'moment';
import { useNavigate } from 'react-router-dom';
import { FIELDS } from 'utils/helper/types.helper';
import { boolean } from 'yup';
import EditProfileHeader from '../components/EditProfileHeader';
import {
  useEditEmployeeFullMutation,
  useFetchEmployeesByIdQuery,
  useRolesLookUpQuery,
} from '../employee.api';
import ProfileValidationScema from '../ProfileValidation';
import PersonalInformation from '../components/PersonalInformation';
import Pay from '../components/PayDetails';

function Jobs({
  setValue,
  watch,
  errors,
}: {
  setValue: UseFormSetValue<FIELDS>;
  watch: UseFormWatch<FIELDS>;
  errors: FieldErrors<FIELDS>;
}) {
  const { data: rolesData } = useRolesLookUpQuery({});
  const isEdited = useAppSelector((state) => state.employee.employeeEdited);

  return (
    <div
      className={`grid ${isEdited ? 'grid-cols-2' : 'grid-cols-2 2xl:grid-cols-3'}  border-t-4 border-white`}
    >
      <div
        className={`col-span-2 px-20 p-8 relative ${isEdited ? 'px-28 min-[1320px]:px-18 min-[1420px]:px-28 ' : 'px-20'}`}
      >
        <SectionHeading text="Jobs" />

        <div
          className={`grid ${isEdited ? 'grid-cols-1 2xl:grid-cols-2' : 'grid-cols-2'}`}
        >
          <Dropdown
            label={STRINGS.primaryJob}
            options={rolesData || []}
            onChange={(val) => {
              setValue('primaryRole', val);
              setValue(
                'roleName',
                rolesData?.filter((item: { id: number }) => {
                  return item.id === val;
                }).name,
              );
            }}
            defaultValue={watch('primaryRole')}
            error={errors?.primaryRole?.message}
          />
          <Dropdown
            label={STRINGS.additonalRole}
            options={rolesData || []}
            onChange={(val) => {
              setValue('additionalRoleId', val);
            }}
            defaultValue={watch('additionalRoleId')}
          />
        </div>
      </div>
    </div>
  );
}

function EditProfile({ asComponent = false }: { asComponent?: boolean }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<FIELDS>({
    resolver: yupResolver(ProfileValidationScema) as any,
    mode: 'onBlur',
  });
  const employee = useAppSelector((state) => state.store.employee);
  const employeeId = useAppSelector((state) => state.employee.selectedEmployee);

  const { data: profileData, isFetching } = useFetchEmployeesByIdQuery(
    asComponent === true ? employeeId : employee?.id,
    {
      skip: asComponent === true ? employeeId === '' : employee.id === '',
    },
  );
  const navigate = useNavigate();
  const [editProfile, { isSuccess, isLoading }] = useEditEmployeeFullMutation();

  useEffect(() => {
    if (profileData) {
      setValue('name', profileData?.name);
      setValue('surName', profileData?.surName);
      setValue(
        'phoneNumber',
        profileData?.phoneNumber === null ? '' : profileData?.phoneNumber,
      );
      setValue('email', profileData?.email === null ? '' : profileData?.email);
      setValue('type', profileData?.type);
      setValue('nic', profileData?.nic);

      setValue('address', profileData?.address);
      setValue('title', profileData?.title);
      setValue('annualSalary', profileData?.annualSalary);
      setValue('monthlySalary', profileData?.monthlySalary);
      setValue('primaryRole', profileData?.roles[0]?.id);
      setValue('additionalRoleId', profileData?.additionalRoleId);
      setValue('payType', profileData?.payType);
      setValue('payDetail', profileData?.payDetail);
      setValue('hourlyRate', profileData?.hourlyRate);
      setValue('isActive', profileData?.isActive);

      setValue('weeklySalary', profileData?.weeklySalary);
      setValue('totalHours', profileData?.totalHours);
      setValue('pin', profileData?.pin);

      setValue(
        'hiringDate',
        moment(profileData?.hiringDate).format('YYYY-MM-DD'),
      );
      const editStores = profileData?.stores?.map(
        (item: { id?: number; name?: string }) => {
          return {
            storeId: item?.id,
            name: item?.name,
            label: item?.name,
            id: item?.id,
            value: item?.id,
          };
        },
      );
      setValue('stores', editStores);
      setValue('storeIds', editStores as any);
      setValue('roleName', profileData?.roles[0]?.name);
    }
  }, [profileData]);

  function onUpdateProfile(data: FIELDS) {
    const payLoad = {
      ...data,
      id: asComponent === true ? employeeId : employee?.id,
      title: data?.title?.toString(),
      roleNames: [data?.roleName],
      roleId: data?.primaryRole,
      userName: data.name + data.surName,
      storeIds: data?.stores?.map((items: { id: number }) => {
        return items?.id;
      }),
      employeeWorkingDays: profileData.employeeWorkingDays,
      isPosUser: profileData.isPosUser,
      isOvertimeAllowed: profileData.isOvertimeAllowed,
      isCommissionAllowed: profileData.isCommissionAllowed,
      isBreakAllowed: profileData.isBreakAllowed,
      isTipAllowed: profileData.isTipAllowed,
    };
    editProfile({ body: payLoad, id: employee.id });
  }

  useEffect(() => {
    if (isSuccess) {
      navigate(-1);
    }
  }, [isSuccess]);
  if (isFetching || isLoading) return <Loader />;
  return (
    <form
      className="h-full overflow-auto relative"
      onSubmit={handleSubmit(onUpdateProfile)}
    >
      {asComponent !== true && <EditProfileHeader />}

      <PersonalInformation
        register={register}
        setValue={setValue}
        watch={watch}
        errors={errors}
      />

      <Jobs setValue={setValue} watch={watch} errors={errors} />
      <Pay
        register={register}
        setValue={setValue}
        watch={watch}
        errors={errors}
      />

      {asComponent === true && (
        <button
          className="sticky  left-[90%] bottom-6 bg-primary py-2 rounded-md px-4 text-white"
          type="submit"
        >
          Save
        </button>
      )}
    </form>
  );
}

export default EditProfile;

EditProfile.defaultProps = { asComponent: boolean };
