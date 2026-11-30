export function HomeSkeleton() {
  return (
    <div aria-busy="true" className="home-sections animate-pulse">
      {/* Hero slideshow skeleton */}
      <div className="skeleton w-full h-[460px] sm:h-[520px] lg:h-[560px] !rounded-none" />

      {/* Collection list skeleton */}
      <div className="bg-[#f0f0f0] section">
        <div className="container">
          <div className="flex items-center justify-between mb-8">
            <div className="skeleton h-8 w-52" />
            <div className="skeleton h-5 w-20" />
          </div>
          <div className="grid grid-cols-2 min-[1000px]:grid-cols-3 min-[1400px]:grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="skeleton aspect-square w-full" />
            ))}
          </div>
        </div>
      </div>

      {/* Featured collection skeleton */}
      <div className="bg-white section">
        <div className="container">
          <div className="flex items-center justify-between mb-8">
            <div className="space-y-2">
              <div className="skeleton h-4 w-36" />
              <div className="skeleton h-8 w-48" />
            </div>
            <div className="skeleton h-5 w-20" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="space-y-3">
                <div className="skeleton aspect-square w-full" />
                <div className="skeleton h-4 w-3/4 mx-auto block" />
                <div className="skeleton h-4 w-1/3 mx-auto block" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
