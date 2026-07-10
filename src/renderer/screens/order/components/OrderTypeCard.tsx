type OrderTypeCardType = {
  label: string;
  onSelectTab: () => void;
  selected: boolean;
};

function OrderTypeCard({
  label,
  onSelectTab,
  selected = false,
}: OrderTypeCardType) {
  return (
    <div
      className={`w-full p-2.5 md:p-4 rounded bg-white shadow-md cursor-pointer hover:bg-primary-light border-2 ${selected ? `border-primary` : `border-gray-light`}`}
      onClick={onSelectTab}
      aria-hidden="true"
    >
      <span className="text-[10px] md:text-sm xl:text-base font-normal md:font-medium break-words">{label}</span>
    </div>
  );
}
export default OrderTypeCard;
