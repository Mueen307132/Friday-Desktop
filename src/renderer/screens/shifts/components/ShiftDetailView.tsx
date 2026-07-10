/* eslint-disable react/require-default-props */
// import { getTimeInBetween } from '@/utils/helper';

import { useRolesLookUpQuery } from 'renderer/screens/profile/employee.api';

export const formatTime = (timeString: string) => {
  const [hourString, minute] = timeString.split(':');
  const hour = +hourString % 24;
  return `${hour % 12 || 12}:${minute}${hour < 12 ? 'AM' : 'PM'}`;
};
// import { ADD_SHIFTMANAGEMENT } from '../../types';
const getTimeInBetween = (startDate: string, endDate: string) => {
  const startTime = startDate?.split('T')[1]?.slice(0, 5);
  const endTime = endDate?.split('T')[1]?.slice(0, 5);
  return `${formatTime(startTime)} - ${formatTime(endTime)}`;
};
type ADD_SHIFTMANAGEMENT = {
  selectedDay?: string;
  isPrimary?: boolean;
  isAdditional?: boolean;
  Day?: string;
  role?: string;
  additionalRole?: string;
  closeModal?: boolean;
  shiftId?: number;
  employeeId?: string;
  employeeName?: string;
  EmployeeId?: string;
  name?: string;
  roleId?: string;
  additionalRoleIdName?: string;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  notes?: string;
  color?: string;
  additionalname?: string;
  additionalRoleId?: string;
  additionalstartDate?: string;
  additionalendDate?: string;
  additionalstartTime?: string;
  additionalendTime?: string;
  additionalnotes?: string;
  additionalcolor?: string;
};

function ShiftDetailView({
  time = '',
  shiftDetails = [],
}: {
  time?: string;
  shiftDetails?: ADD_SHIFTMANAGEMENT[];
}) {
  const { data: allRoles } = useRolesLookUpQuery({});

  const nameByRole = (roleId: string) =>
    (allRoles?.filter((roles?: { id?: string }) => roles?.id === roleId) as {
      name?: string;
    }[]) || [];

  const {
    startDate = '',
    endDate = '',
    roleId = '',
    additionalRoleId = '',
    color = '',
  } = shiftDetails[0] || {};

  const doubleRoleView = shiftDetails?.map(
    (view: ADD_SHIFTMANAGEMENT, index: number) => (
      <span
        className={` my-2 text-left pl-1 rounded-md flex flex-col  w-full h-[50px]`}
        role="button"
        key={index}
        style={{
          background: `${view?.color}30 0% 0% no-repeat `,
          borderLeft: `4.5px solid ${view?.color}99`,
        }}
      >
        <p className="font-bold">
          {nameByRole(
            view?.roleId
              ? (view?.roleId as string)
              : (view?.additionalRoleId as string),
          )[0]?.name || '-'}
        </p>
        <p className="font-lighter text-gray-500 text-sm">
          {time ||
            getTimeInBetween(
              view?.startDate as string,
              view?.endDate as string,
            )}
        </p>
      </span>
    ),
  );

  return (
    <div>
      {shiftDetails?.length === 1 ? (
        <span
          role="button"
          className="bg-red-300 pl-1 my-2 text-left flex-col justify-center rounded-md flex h-[100px]"
          style={{
            background: `${color}30 0% 0% no-repeat `,
            borderLeft: `4.5px solid ${color}99`,
          }}
        >
          <p className="font-bold">
            {nameByRole(
              roleId ? (roleId as string) : (additionalRoleId as string),
            )[0]?.name || '-'}
          </p>
          <p className="font-lighter text-gray-500 text-sm">
            {time || getTimeInBetween(startDate as string, endDate as string)}
          </p>
        </span>
      ) : (
        <span className="w-[90%]">{doubleRoleView}</span>
      )}
    </div>
  );
}

export default ShiftDetailView;
