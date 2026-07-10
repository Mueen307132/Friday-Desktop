import { useEffect, useState } from 'react';

export type PRINTERS = {
  name: string;
  displayName: string;
  description: string;
  status: number;
  isDefault: boolean;
};
const intialState: PRINTERS[] = [];

function useFetchPrintersList(): {
  isLoading: boolean;
  error: any;
  isError: boolean;
  data: PRINTERS[];
  isSuccess: boolean;
} {
  const [transferable, setTransferable] = useState<{
    isLoading: boolean;
    error: any;
    isError: boolean;
    isSuccess: boolean;
    data: PRINTERS[];
  }>({
    isLoading: true,
    error: null,
    isError: false,
    data: intialState,
    isSuccess: false,
  });

  useEffect(() => {
    const execute = async () => {
      try {
        const pritnersList = await window.app.getPrintersList();
        setTransferable({
          ...transferable,
          data: pritnersList,
          isLoading: false,
          isSuccess: true,
        });
      } catch (ex) {
        setTransferable({
          isError: true,
          data: intialState,
          isLoading: false,
          isSuccess: false,
          error: ex,
        });
      }
    };
    execute();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return transferable;
}

export default useFetchPrintersList;
