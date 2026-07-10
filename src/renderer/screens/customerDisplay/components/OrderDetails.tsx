import { useEffect, useRef, useState } from 'react';

const SLIDE_DURATION = 5000;

function CartDetails() {
  const [promotionImages, setPromotionImages] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    window.app.getPromotions().then((images) => {
      if (images && images.length > 0) setPromotionImages(images);
    });
  }, []);

  useEffect(() => {
    if (promotionImages.length <= 1) return;

    intervalRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % promotionImages.length);
    }, SLIDE_DURATION);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [promotionImages]);

  const goTo = (index: number) => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setCurrentIndex(index);
    intervalRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % promotionImages.length);
    }, SLIDE_DURATION);
  };

  return (
    <div className="flex flex-col h-full bg-[#D6D8DC]">
      {/* Top accent bar */}
      <div className="h-1 shrink-0 bg-gradient-to-r from-pink-500 via-violet-500 to-blue-600" />

      {/* Promotions — fills all remaining space */}
      <div className="flex-1 min-h-0 mx-5 my-5 rounded-2xl overflow-hidden relative">
        {promotionImages.length > 0 ? (
          <>
            {promotionImages.map((src, index) => (
              <div
                key={index}
                className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                  index === currentIndex
                    ? 'opacity-100'
                    : 'opacity-0 pointer-events-none'
                }`}
              >
                {/* Main image — always fully visible, never cropped */}
                <img
                  src={src}
                  alt={`Promotion ${index + 1}`}
                  className="relative w-full h-full object-cover"
                />
              </div>
            ))}

            {promotionImages.length > 1 && (
              <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2 z-10">
                {promotionImages.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => goTo(index)}
                    className={`rounded-full transition-all duration-300 focus:outline-none ${
                      index === currentIndex
                        ? 'w-6 h-2.5 bg-blue-600 shadow-md shadow-blue-300'
                        : 'w-2.5 h-2.5 bg-white/60 hover:bg-white/90'
                    }`}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-4 p-6">
            <div className="w-20 h-20 rounded-2xl bg-gray-50 border border-gray-200 flex items-center justify-center">
              <svg
                className="w-10 h-10 text-gray-300"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
            <div className="text-center">
              <p className="text-gray-500 text-sm font-semibold">
                No Promotions
              </p>
              <p className="text-gray-400 text-xs mt-1">
                Add images to assets/promotions
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default CartDetails;
