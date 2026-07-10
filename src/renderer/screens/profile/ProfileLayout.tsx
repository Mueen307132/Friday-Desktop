/* eslint-disable no-undef */
import Tabs from 'renderer/components/Tabs';
import { useAppSelector } from 'renderer/hooks/useRedux';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import { STRINGS } from 'utils/language/en';

type ProfileLayoutProps = {
  children: string | JSX.Element | JSX.Element[];
};

function ProfileLayout({ children }: ProfileLayoutProps) {
  const thisTerminal = useAppSelector((state) => state.store.terminal) as any;

  const TABS = [
    { label: STRINGS.account, to: APP_ROUTES.profileFull },
    ...(thisTerminal?.isMaster
      ? [{ label: STRINGS.team, to: APP_ROUTES.teamFull }]
      : []),
    { label: STRINGS.schedule, to: APP_ROUTES.scheduleFull },
  ];
  return (
    <div className="h-full">
      <Tabs tabs={TABS} />
      <div className="h-[92%]">{children}</div>
    </div>
  );
}
export default ProfileLayout;
