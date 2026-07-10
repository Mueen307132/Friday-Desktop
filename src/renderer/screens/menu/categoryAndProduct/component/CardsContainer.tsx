type CardsCotnainerProps = {
  children: React.ReactNode;
};

import React from 'react';

function CardsCotnainer({ children }: CardsCotnainerProps) {
  return (
    <div className="container mx-auto">
      <div className="grid grid-cols-4 gap-x-1.5 gap-y-1 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-8 2xl:grid-cols-8 min-[1800px]:gap-x-2 min-[1800px]:gap-y-1.5">
        {children}
      </div>
    </div>
  );
}

export default CardsCotnainer;
