import { createContext, useState } from 'react';

const OpenShitContext = createContext(false);
const OpenShitDispatchContext = createContext((_value: boolean) => {
  // eslint-disable-next-line no-console
  console.log(_value);
});

function OpenShitProvider({ children }: any) {
  const [active, setActive] = useState<boolean>(false);
  return (
    <OpenShitContext.Provider value={active}>
      <OpenShitDispatchContext.Provider value={setActive}>
        {children}
      </OpenShitDispatchContext.Provider>
    </OpenShitContext.Provider>
  );
}

export { OpenShitProvider, OpenShitContext, OpenShitDispatchContext };
