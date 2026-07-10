import { useAppSelector } from 'renderer/hooks/useRedux';

/* eslint-disable no-undef */
type LeftRightContainerProps = {
  LeftContainer: () => JSX.Element;
  RightContainer: () => JSX.Element;
};

function LeftRightContainer({
  LeftContainer,
  RightContainer,
}: LeftRightContainerProps) {
  return (
    <div className="flex h-full min-h-0 w-full">
   
        <>
          <div className="flex h-full min-h-0 w-[68%] min-w-0 flex-col xl:w-[72%]">
            <div className="relative flex h-full min-h-0 flex-1 flex-col">
              <LeftContainer />
            </div>
          </div>
          <div className="relative z-[1] flex h-full min-h-0 w-[32%] min-w-[280px] flex-shrink-0 flex-col border-l-2 bg-white shadow-md xl:w-[28%]">
            <RightContainer />
          </div>
        </>
    
    </div>
  );
}

export default LeftRightContainer;
