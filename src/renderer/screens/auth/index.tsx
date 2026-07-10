import { useAppDispatch } from 'renderer/hooks/useRedux';
import { showAlert } from 'renderer/utils/alert';
import { useContext, useEffect, useRef, useState } from 'react';
import { LoaderDispatchContext } from 'renderer/lib/context/LoaderContext';
import { DecodeJwt } from 'utils/helper';
import { getUniqueIndentifier } from 'renderer/lib/store/BaseQuery/baseQueryWithReauth';
import { logoFriday } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import CHANNELS from 'utils/Channels';
import Inputmask from 'inputmask';
import PinInput from './components/PinInput';
import { useTerminalLoginMutation } from './auth.api';
import { useLazyFetchTerminalInfoQuery } from '../store/store.api';
import setStoreData, { addKitchenPrinters } from './auth.helper';
import {
  useLazyFetchMenuQuery,
  useLazyFetchPOSLimitDiscountsQuery,
} from '../menu/menu.api';
import { resetCart } from '../cart/cart.slice';
import { setCurrency } from '../store/store.slice';

function Login() {
  const inputRef = useRef(null);
  const dispatch = useAppDispatch();
  const setLoader = useContext(LoaderDispatchContext);
  const [otp, setOtp] = useState('');

  // Fetch MENU
  const [fetchMenu] = useLazyFetchMenuQuery();
  const [fetchPOSDiscounts] = useLazyFetchPOSLimitDiscountsQuery();

  // Terminal Login
  const [login, { isSuccess, data, isError: terminalError }] =
    useTerminalLoginMutation();

  // Terminal Info
  const [fetchTerminalInfo, { isSuccess: terminalSuccess, data: store }] =
    useLazyFetchTerminalInfoQuery();

  const syncMenu = async () => {
    await fetchMenu(store?.storeDetail?.id)
      .then(async (response) => {
        if (response.isSuccess) {
          await fetchPOSDiscounts(store?.storeDetail?.id).then(
            async (discounResponse) => {
              if (discounResponse.isSuccess) {
                await window.app.insertMenu({
                  ...response?.data,
                  posDiscountLimit: discounResponse.data || [],
                });
                dispatch(resetCart());
              } else if (response.isError) {
                console.log('Date sync Failed');
              }
              setLoader(false);
              return true;
            },
          );
        } else if (response.isError) {
          console.log('Date sync Failed');
        }
        setLoader(false);
        return true;
      })
      .catch((ex) => {
        setLoader(false);
        console.log(`${ex}, ERROR DURING SYNCING`);
      });
  };

  useEffect(() => {
    if (inputRef.current) {
      Inputmask('9999 9999 9999').mask(inputRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isSuccess) {
      const execute = async () => {
        const payload = DecodeJwt(data?.access_token);
        if (payload.scope === 'TerminalCodeApp') {
          showAlert('Already logged in on another device!');
          setLoader(false);
        } else {
          const tokens = {
            access_token: data?.access_token,
            refresh_token: data?.refresh_token,
            terminalPin: otp,
          };
          await window.app.setIntoStorage({
            key: 'token',
            value: JSON.stringify(tokens),
          });
          fetchTerminalInfo(otp);
        }
      };
      execute();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSuccess]);

  useEffect(() => {
    if (terminalSuccess) {
      const StoreData = store?.storeDetail;
      if (StoreData) {
        window.app.setIntoStorage({
          key: 'store-config',
          value: JSON.stringify(StoreData),
        });
        window.app.setIntoStorage({
          key: 'currency',
          value: StoreData.currency?.symbol,
        });
        dispatch(setCurrency(StoreData.currency?.symbol));
        if (StoreData.terminals.isMaster === true) {
          addKitchenPrinters(StoreData?.kitchen_printers);
        }
        setStoreData(StoreData, dispatch, data?.access_token, setLoader, true);
        window.app.ipcRenderer.sendMessage(CHANNELS.REFRESH, 1);
        setLoader(false);

        // syncMenu();
      } else {
        setLoader(false);
        showAlert('Invalid Credentials');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terminalSuccess]);

  useEffect(() => {
    if (terminalError) {
      showAlert('Invalid Code!');
      setLoader(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terminalError]);

  useEffect(() => {
    const execute = async () => {
      const uniqueIdentifier = await getUniqueIndentifier();
      const ip = await window.app.getIpAddress();
      login({
        uniqueIdentifier,
        terminalCode: otp,
        ip: ip[0] || '',
      });
    };
    if (otp?.length === 12) {
      setLoader(true);
      execute();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp]);

  const handleLogin = async (pin: string) => {
    setLoader(true);
    setOtp(pin);
  };

  return (
    <div className="flex flex-col items-center gap-4 justify-center h-screen bg-white">
      <div className="w-[20%] flex flex-col items-center gap-[60px] max-[1400px]:w-[30%] max-[1200px]:[w-40%]">
        <img src={logoFriday} alt="logo-main" className="h-[70px]" />
        <PinInput
          ref={inputRef}
          heading={STRINGS.enterTerminalCode}
          onLogin={handleLogin}
          length={12}
          placeholder="0000 0000 0000"
        />
      </div>
    </div>
  );
}

export default Login;
