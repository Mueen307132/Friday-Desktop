import { createContext, useState } from 'react';

const LoaderContext = createContext(false);
const LoaderDispatchContext = createContext((value: boolean) => {
  // eslint-disable-next-line no-console
});

function LoaderProvider({ children }: any) {
  const [active, setActive] = useState(false);
  return (
    <LoaderContext.Provider value={active}>
      <LoaderDispatchContext.Provider value={setActive}>
        {children}
      </LoaderDispatchContext.Provider>
    </LoaderContext.Provider>
  );
}

export { LoaderProvider, LoaderContext, LoaderDispatchContext };
