import { Link, useLocation } from 'react-router-dom';
import HeaderContainer from '../HeaderContainer';

type TabsType = {
  tabs: { label: string; to: string }[];
};
function Tabs({ tabs }: TabsType) {
  const { pathname } = useLocation();

  return (
    <HeaderContainer>
      <div className="flex items-center gap-8">
        {tabs.map(({ label, to }) => (
          <Link
            className={`cursor-pointer hover:color-gray hover:text-primary py-1 rounded-md ${
              pathname === to ? 'bg-primary px-2' : ''
            }`}
            to={to}
            key={label}
          >
            <h1
              className={`text-xl font-bold w-max ${
                pathname === to ? 'text-white' : ''
              } max-[1400px]:text-base`}
            >
              {label}
            </h1>
          </Link>
        ))}
      </div>
    </HeaderContainer>
  );
}

export default Tabs;
