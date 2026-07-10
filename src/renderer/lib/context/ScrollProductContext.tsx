import { MutableRefObject, createContext, useRef } from 'react';

type ScrollRefContextType = MutableRefObject<HTMLDivElement | null>;

const ScrollProductContext = createContext<ScrollRefContextType | null>(null);

function ScrollProductProvider({ children }: any) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <ScrollProductContext.Provider value={ref}>
      {children}
    </ScrollProductContext.Provider>
  );
}

export { ScrollProductProvider, ScrollProductContext };
