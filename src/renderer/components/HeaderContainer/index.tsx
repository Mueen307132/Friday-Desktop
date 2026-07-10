/* eslint-disable no-undef */
type HeaderContainerProps = {
  children: string | JSX.Element | JSX.Element[];
};

function HeaderContainer({ children }: HeaderContainerProps) {
  return (
    <div className="flex items-stretch justify-between px-4 h-[8%] bg-primary-light border-b-2">
      {children}
    </div>
  );
}

export default HeaderContainer;
