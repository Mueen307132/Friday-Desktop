function NotificationListSidebar() {
  return (
    <div className="flex flex-col ml-2 h-full overflow-auto">
      <div>
        <span className="py-1 px-2 font-semibold text-lg bg-gray">
          Yesterday, August 1
        </span>
        <div className="divide-y divide-gray-light my-1">
          <div
            className="flex justify-between py-2 px-4 items-center bg-primary   cursor-pointer"
            aria-hidden
          >
            <div className="flex flex-col">
              <span className="font-semibold text-white">SU-1252</span>
              <p className="text-sm font-light text-white">WLA Website</p>
            </div>
            <div>
              <span className="text-sm align-top text-white">6:34 Pm</span>
            </div>
          </div>
        </div>
      </div>
      {Array(10)
        .fill(1)
        .map(() => {
          return (
            <div>
              <span className="py-1 px-2 font-semibold text-lg bg-gray">
                Yesterday, August 12
              </span>
              <div className="divide-y divide-gray-light my-1">
                <div
                  className="flex justify-between py-2 px-4 items-center bg-white   cursor-pointer"
                  aria-hidden
                >
                  <div className="flex flex-col">
                    <span className="font-semibold">SU-1252</span>
                    <p className="text-sm font-normal text-gray-600">
                      WLA Website
                    </p>
                  </div>
                  <div>
                    <span className="text-sm align-top text-gray-600">
                      6:34 Pm
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
    </div>
  );
}

export default NotificationListSidebar;
