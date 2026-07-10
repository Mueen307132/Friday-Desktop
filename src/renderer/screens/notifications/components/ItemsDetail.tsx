function ItemsDetail() {
  return (
    <div className="pb-4">
      <span className="font-extrabold text-xl">Items</span>
      <div className="grid grid-cols-2 justify-between bg-white border border-gray-300 rounded px-4 py-2">
        <div>Sandwich</div>
        <span className="text-end font-semibold">450.00</span>
        <div className="col-span-2 flex pt-4 text-gray-lighter">
          <span className="w-[10%]">Bread Cheese</span>
          <div className="flex flex-col w-full">
            <div className="flex w-full justify-between">
              <span>- Sesame Seed Bread</span>
              <span className="text-red-400">+60</span>
            </div>

            <div className="flex w-full justify-between">
              <span>- Goat Cheese</span>
              <span className="text-red-400">+100</span>
            </div>
            <div className="flex w-full justify-between">
              <span>- Feta Ceese</span>
              <span className="text-red-400">+60</span>
            </div>
          </div>
        </div>
        <div className="col-span-2 flex pt-4 text-gray-lighter">
          <span className="w-[10%]">Veggies</span>
          <div className="flex flex-col w-full">
            <div className="flex w-full justify-between">
              <span>- Olives</span>
              <span className="text-red-400">+60</span>
            </div>

            <div className="flex w-full justify-between">
              <span>- Onion</span>
              <span className="text-red-400">+60</span>
            </div>
            <div className="flex w-full justify-between">
              <span>- Pickles</span>
              <span className="text-red-400">+60</span>
            </div>
          </div>
        </div>
        <div className="col-span-2 flex pt-4 text-gray-lighter">
          <span className="w-[10%]">Sauces</span>
          <div className="flex flex-col w-full">
            <div className="flex w-full justify-between">
              <span>- Chilli Sauce</span>
              <span className="text-red-400">+60</span>
            </div>

            <div className="flex w-full justify-between">
              <span>- Mayonnaise</span>
              <span className="text-red-400">+60</span>
            </div>
            <div className="flex w-full justify-between">
              <span>- Honey Mustard</span>
              <span className="text-red-400">+60</span>
            </div>
            <div className="flex w-full justify-between">
              <span>- Mustard Sauce</span>
              <span className="text-red-400">+60</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
export default ItemsDetail;
