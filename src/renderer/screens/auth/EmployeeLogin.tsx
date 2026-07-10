import { useContext, useEffect, useState } from 'react';
import { showAlert } from 'renderer/utils/alert';
import { LoaderDispatchContext } from 'renderer/lib/context/LoaderContext';
import { useAppDispatch } from 'renderer/hooks/useRedux';

import { OpenShitDispatchContext } from 'renderer/lib/context/OpenShiftContext';
import moment from 'moment';
import PinInput from './components/PinInput';
import WelcomeMessage from './components/WelcomeMessage';
import LoginWithDifferentAccountButton from './components/LoginWithDifferentAccountButton';
import {
  seedInternalSettings,
  setEmployee,
  setOrderId,
} from '../store/store.slice';
import setStoreData from './auth.helper';
import { useNavigate } from 'react-router-dom';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import {
  useEmployeeLoginMutation,
  useLazyCheckTodayOpenShiftQuery,
  useLazyVerifyEmployeeQuery,
  useVerifyEmployeeQuery,
} from 'renderer/hooks/masterSlaveHooksSlices/employee/employee.api';
import { replaceFirstDigit } from '../order/helper.order';

function EmployeeLogin() {
  const dispatch = useAppDispatch();
  const setOpenShift = useContext(OpenShitDispatchContext);
  const setLoader = useContext(LoaderDispatchContext);
  const [storeData, setLocalStoreData] = useState({
    store: null,
    employees: null,
  });
  const [checkTodayOpenShiftMutate] = useLazyCheckTodayOpenShiftQuery();
  const navigate = useNavigate();

  const [otp, setOtp] = useState('');
  useEffect(() => {
    const getStoreInfo = async () => {
      const storeData = await window.app.getFromStorage('store-config');
      const employees = await window.app.employeeCount();
      setLocalStoreData({ store: storeData, employees: employees });
    };
    getStoreInfo();
  }, []);
  const [loginThisEmployee] = useEmployeeLoginMutation();

  useEffect(() => {
    const execute = async () => {
      setLoader(true);
      const rest = await loginThisEmployee({ pin: otp } as any).then(
        async (response: any) => {
          if (response?.data?.id) {
            const employee = response?.data || {};

            const token = await window.app.getFromStorage('token');
            const storeData = await window.app.getFromStorage('store-config');
            const internalSettings =
              await window.app.getFromStorage('internalSettings');
            const accessToken = JSON.parse(token)?.access_token;
            setStoreData(
              JSON.parse(storeData),
              dispatch,
              accessToken,
              setLoader,
              false,
            );

            if ('kickCashDrawer' in JSON.parse(internalSettings || '{}')) {
              dispatch(seedInternalSettings(JSON.parse(internalSettings)));
            }

            if (!employee?.shiftDetails?.id) {
              const thisTerminal = JSON.parse(storeData)?.terminals;
              if (!thisTerminal.isMaster) {
                showAlert('Please create Shift on Master terminal');
              } else {
                dispatch(setEmployee(employee));
                setOpenShift(true);
              }
            } else {
              dispatch(
                setOrderId(
                  replaceFirstDigit(
                    employee?.shiftDetails?.orderCode,
                    JSON.parse(storeData).terminals.sequenceNumber ||
                      JSON.parse(storeData).terminals.id,
                  ) ??
                    replaceFirstDigit(
                      1001,
                      JSON.parse(storeData).terminals.sequenceNumber ||
                        JSON.parse(storeData).terminals.id,
                    ),
                ),
              );
              dispatch(setEmployee(employee));
            }
            const terminals = JSON.parse(storeData ?? {})?.terminals ?? {};
            if (terminals?.isMaster == false) {
              window.app.stopServer();
            }
          } else {
            showAlert('Invalid pin!');
          }
        },
      );
      setLoader(false);
    };
    if (otp.length === 4) {
      execute();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp]);

  const handleLogin = async (pin: string) => {
    setOtp(pin);
  };
  return (
    <div className="flex flex-col items-center gap-4 justify-center h-screen bg-white">
      <div className="w-[20%] flex flex-col items-center gap-[40px] max-[1400px]:w-[30%] max-[1200px]:[w-40%]">
        <WelcomeMessage />
        <PinInput onLogin={handleLogin} />
      </div>
      {(!storeData.employees || !storeData.store) && (
        <LoginWithDifferentAccountButton />
      )}
    </div>
  );
}

export default EmployeeLogin;
