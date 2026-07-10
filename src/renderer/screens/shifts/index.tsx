import { useEffect, useMemo, useState } from 'react';
import moment from 'moment';
import { useShiftListQuery } from 'renderer/screens/profile/employee.api';
import { useAppSelector } from 'renderer/hooks/useRedux';
import Loader from 'renderer/components/Loader';
import ShiftsListing from './views/ShiftListing';
import CustomSelect from './components/Employee';

const startOfWeek = moment().startOf('week').toDate();
const endOfWeek = moment().endOf('week').toDate();

function ScheduleManagement() {
  const store = useAppSelector((state) => state.store.store);
  const { selectedDate, role } = useAppSelector((state) => state.shift);
  const [usersData, setUsersData] = useState<
    { employeeName: string; employeeId: string }[]
  >([]);

  const [dates, setDates] = useState<{
    start: string;
    end: string;
    filter?: boolean;
  }>({
    start:
      role === 2 ? moment(startOfWeek).format() : moment(new Date()).format(),
    end: role === 2 ? moment(endOfWeek).format() : moment(new Date()).format(),
  });
  const {
    data: shiftList,
    isSuccess,
    isFetching,
    isLoading,
  } = useShiftListQuery({
    StartDate: Number(role) === 1 ? selectedDate.split('T')[0] : dates?.start,
    EndDate: Number(role) === 1 ? selectedDate.split('T')[0] : dates?.end,
    StoreIds: JSON.stringify([store?.id]),
  });

  const [selectedUser, setSelectedUser] = useState<
    { employeeName: string; employeeId: string }[]
  >([]);

  const sortedEmployees = useMemo(() => {
    return (
      [...(shiftList || [])]?.sort(
        (
          employeesLeft: { employeeName: string },
          employeesRight: { employeeName: string },
        ) => {
          if (
            employeesLeft?.employeeName?.toLowerCase() <
            employeesRight?.employeeName?.toLowerCase()
          ) {
            return -1;
          }
          if (
            employeesLeft?.employeeName?.toLowerCase() >
            employeesRight?.employeeName?.toLowerCase()
          ) {
            return 1;
          }
          return 0;
        },
      ) || []
    );
  }, [shiftList]);

  useEffect(() => {
    if (role === 2) {
      setDates({
        start: moment(moment(selectedDate).startOf('week').toDate()).format(),
        end: moment(moment(selectedDate).endOf('week').toDate()).format(),
      });
    } else {
      setDates({
        start: moment(selectedDate).format(),
        end: moment(selectedDate).format(),
      });
    }
  }, [selectedDate, role]);

  useEffect(() => {
    if (
      !isFetching &&
      (isSuccess || (sortedEmployees?.length && !usersData?.length))
    ) {
      setUsersData(
        sortedEmployees as { employeeName: string; employeeId: string }[],
      );
    } else {
      setUsersData([]);
    }
  }, [isSuccess, shiftList, isFetching]);
  const onChange = (values: { employeeName: string; employeeId: string }[]) => {
    if (values?.length) {
      setUsersData(values);
      setSelectedUser(values);
    } else {
      setUsersData(
        sortedEmployees as {
          employeeName: string;
          employeeId: string;
        }[],
      );
      setSelectedUser([]);
    }
  };
  const Employee = (
    <CustomSelect
      isMulti={true}
      value={selectedUser}
      onChange={onChange}
      placeHolder="Select Users"
      options={sortedEmployees}
    />
  );
  return (
    <div className="h-full">
      {isLoading && <Loader />}
      <ShiftsListing shiftList={usersData} dates={dates} Employee={Employee} />
    </div>
  );
}

export default ScheduleManagement;
