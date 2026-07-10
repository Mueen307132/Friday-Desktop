/* eslint-disable react/require-default-props */
import { useNavigate } from 'react-router-dom';
import Loader from 'renderer/components/Loader';
import { useAppSelector } from 'renderer/hooks/useRedux';
import { StringToPhoneNumberMask } from 'utils';
import { DecoratedPrice } from 'utils/helper';
import { userCircle } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import { useDispatch } from 'react-redux';
import AttendenceComponent from '../components/AttendenceComponent';
import { setEmployeeEditMode } from '../employee.slice';
import { useEmployeeByIdQuery } from 'renderer/hooks/masterSlaveHooksSlices/employee/employee.api';

function SectionItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="font-bold text-sm">{label}</span>
      <span className="line-clamp-2 max-w-[300px]">{value}</span>
    </div>
  );
}

function Heading({ text }: { text: string }) {
  return <span className="font-bold text-xl">{text}</span>;
}

function Account({ asComponent = false }: { asComponent?: boolean }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const employee = useAppSelector((state) => state.store.employee);
  const employeeId = useAppSelector((state) => state.employee.selectedEmployee);

  const { data, isFetching } = useEmployeeByIdQuery(
    asComponent ? employeeId : employee?.id,
    {
      skip: asComponent ? employeeId === '' : employee?.id === '',
    },
  );

  if (isFetching) return <Loader />;

  const getPrimaryRole = () => {
    const primaryRoles = data?.roles?.filter(
      (role: { isPrimaryRole: boolean }) => role.isPrimaryRole,
    );
    return primaryRoles?.length > 0 ? primaryRoles[0].name : '-';
  };

  const getRolesString = () =>
    data?.roles?.map((role: { name: string }) => role.name).join(', ');

  const getStores = () =>
    data?.stores?.map((role: { name: string }) => role.name).join(', ');

  return (
    <div className="relative flex">
      <div className="flex flex-row p-[50px] w-full">
        <div className="flex flex-col space-y-4 w-[30%]">
          <div className="flex flex-col gap-1">
            <img src={userCircle} alt="user-img" className="h-20 w-20" />
            <span className="font-semibold text-2xl">{`${data?.name} ${data?.surName ?? ''}`}</span>
            <span className="text-sm">{data?.email}</span>
          </div>
          <AttendenceComponent
            employee={data}
            editable={data?.id === employee?.id ? true : false}
          />
          <div className="flex flex-col space-y-2 gap-4">
            <SectionItem
              label={STRINGS.phoneNumber}
              value={
                data?.phoneNumber
                  ? StringToPhoneNumberMask(data?.phoneNumber)
                  : '-'
              }
            />
            <SectionItem label={STRINGS.email} value={data?.email} />
            <SectionItem label={STRINGS.address} value={data?.address} />
            <SectionItem label="Creation Source" value="-" />
          </div>
        </div>

        <div className="flex ml-10 w-[70%]">
          <div className="h-100 w-1 bg-stone-100" />
          <div className="flex flex-row space-x-20">
            <div className="flex flex-col space-y-4 gap-4">
              <div className="flex flex-col pl-10 space-y-4 gap-2">
                <Heading text="Jobs" />
                <SectionItem label="Primary Job" value={data?.role} />
                {data?.id === employee?.id && (
                  <SectionItem
                    label="Hourly Rate"
                    value={DecoratedPrice(data?.hourlyRate ?? 0, false)}
                  />
                )}
              </div>
              <div className="w-96 h-1 bg-stone-100" />
              <div className="flex flex-col pl-10 space-y-4 gap-2">
                <Heading text="Access" />
                <SectionItem label="Permission Set" value={data?.role} />
                <SectionItem label="Location" value={data?.storeName} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* <div className="absolute right-10 top-10">
        <button
          type="button"
          className="text-primary font-semibold border border-primary p-2 rounded uppercase hover:shadow-md"
          onClick={() => {
            if (asComponent) {
              dispatch(setEmployeeEditMode(true));
            } else {
              dispatch(setEmployeeEditMode(false));
              navigate(`${APP_ROUTES.editProfileFull}/${data.id}`);
            }
          }}
        >
          <span> {STRINGS.editProfile}</span>
        </button>
      </div> */}
    </div>
  );
}

export default Account;
