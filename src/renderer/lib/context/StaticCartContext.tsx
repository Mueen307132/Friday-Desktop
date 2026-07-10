import { createContext, useState } from 'react';

const StaticCartContext = createContext(false);
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const StaticCartDispatchContext = createContext((_value: boolean) => {});

function StaticCartProvider({ children }: any) {
  const [active, setActive] = useState<boolean>(false);
  return (
    <StaticCartContext.Provider value={active}>
      <StaticCartDispatchContext.Provider value={setActive}>
        {children}
      </StaticCartDispatchContext.Provider>
    </StaticCartContext.Provider>
  );
}

export { StaticCartProvider, StaticCartContext, StaticCartDispatchContext };
