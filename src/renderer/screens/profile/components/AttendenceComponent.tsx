import { STRINGS } from 'utils/language/en';
import { useState } from 'react';
import { showAlert } from 'renderer/utils/alert';
import { ConvertUTCTimeToLocal } from 'utils';
import { useAppDispatch } from 'renderer/hooks/useRedux';
import { setEmployee } from 'renderer/screens/store/store.slice';
import PinInputModal from './PinInputModal';
import {
  useEmployeeClockInMutation,
  useEmployeeClockOutMutation,
  useTodaysAttendanceByEmployeeQuery,
} from 'renderer/hooks/masterSlaveHooksSlices/employee/employee.api';
import { skipToken } from '@reduxjs/toolkit/query';

function AttendenceComponent({
  employee,
  editable,
}: {
  employee: any;
  editable: boolean;
}) {
  const dipatch = useAppDispatch();
  const [showPinModal, setShowPinModal] = useState(false);
  const [isClockIn, setIsClockIn] = useState(false);
  const { data, isLoading } = useTodaysAttendanceByEmployeeQuery(
    employee?.id ? employee?.id : skipToken,
    { refetchOnMountOrArgChange: true },
  );
  const [handleClockIn] = useEmployeeClockInMutation();
  const [handleClockOut] = useEmployeeClockOutMutation();

  if (isLoading) return <div />;
  const getPrimaryRole = () => {
    const primaryRoles = employee?.roles?.filter(
      (role: { isPrimaryRole: boolean }) => role.isPrimaryRole,
    );
    return primaryRoles?.length > 0 ? primaryRoles[0].name : '-';
  };

  const onClockIn = () => {
    setIsClockIn(true);
    setShowPinModal(true);
  };

  const onClockOut = () => {
    setIsClockIn(false);
    setShowPinModal(true);
  };

  const onCloseModal = () => {
    setShowPinModal(false);
    setIsClockIn(false);
  };

  const onPinReady = async (pin: string) => {
    if (isClockIn) {
      await handleClockIn({
        pin,
        empId: employee?.id,
        name: employee?.name,
        role: getPrimaryRole(),
      }).then((isDone: any) => {
        if (isDone?.data) {
          onCloseModal();
        } else {
          showAlert('PIN is invalid!');
        }
      });
    } else {
      if (employee?.id) {
        await handleClockOut({
          pin,
          empId: employee?.id,
        }).then((isDone: any) => {
          if (isDone?.data) {
            dipatch(
              setEmployee({
                id: '',
                name: '',
              }),
            );
            onCloseModal();
          } else {
            showAlert('PIN is invalid!');
          }
        });
      }
    }
  };

  const getClockInString =
    data?.clockIn && data?.clockIn !== null && data?.clockIn !== ''
      ? `IN: ${ConvertUTCTimeToLocal(data?.clockIn)}`
      : STRINGS.clockIn;

  const getClockOutString =
    data?.clockOut && data?.clockOut !== null && data?.clockOut !== ''
      ? `OUT: ${ConvertUTCTimeToLocal(data?.clockOut)}`
      : STRINGS.clockOut;

  return (
    <div className="w-[300px] px-2">
      <button
        type="button"
        className="text-sm text-primary font-semibold border border-primary border-r-0 p-2 rounded-l-lg uppercase hover:shadow-md w-[50%]"
        onClick={onClockIn}
        disabled={getClockInString !== STRINGS.clockIn || editable === false}
        title="ClockIn"
      >
        <span>{getClockInString}</span>
      </button>
      <button
        type="button"
        className={`text-sm text-primary font-semibold border border-primary p-2 rounded-r-lg uppercase w-[50%] ${getClockInString === STRINGS.clockIn ? 'opacity-50' : 'hover:shadow-md'}`}
        onClick={onClockOut}
        disabled={
          getClockOutString !== STRINGS.clockOut ||
          getClockInString === STRINGS.clockIn ||
          editable === false
        }
      >
        <span>{getClockOutString}</span>
      </button>
      {showPinModal && (
        <PinInputModal onCloseModal={onCloseModal} onPinReady={onPinReady} />
      )}
    </div>
  );
}

export default AttendenceComponent;
