import { useEffect } from 'react';
import { useAppSelector } from './useRedux';
import { useUpdateTerminalIpAddressMutation } from 'renderer/screens/store/store.api';

const FOUR_MINUTES = 4 * 60 * 1000;

export function useTerminalIpSync() {
  const terminal = useAppSelector((state) => state.store.terminal);
  const [updateIp] = useUpdateTerminalIpAddressMutation();

  useEffect(() => {
    if (!terminal.isMaster) return;

    const sync = async () => {
      const addresses: string[] = await window.app.getIpAddress();
      const ipAddress = addresses?.[0];
      if (ipAddress) {
        updateIp({
          id: terminal.id,
          terminalCode: terminal.code,
          ipAddress,
        }).catch(() => {});
      }
    };

    sync();
    const interval = setInterval(sync, FOUR_MINUTES);
    return () => clearInterval(interval);
  }, [terminal.isMaster, terminal.id, terminal.code, updateIp]);
}
