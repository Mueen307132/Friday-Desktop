type CardsCotnainerProps = {
  // eslint-disable-next-line no-undef
  children: JSX.Element[];
};

function DealsContainer({ children }: CardsCotnainerProps) {
  return (
    <div className="container mx-auto">
      <div className="grid grid-cols-1 gap-2 md:grid-cols-4 md:gap-2 lg:grid-cols-4 lg:gap-2 xl:grid-cols-5 xl:gap-2 2xl:grid-cols-6 min-[1800px]:gap-4">
        {children}
      </div>
    </div>
  );
}

export default DealsContainer;
