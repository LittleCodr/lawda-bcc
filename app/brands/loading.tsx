import { Skeleton } from "@/components/Skeleton";

export default function BrandsLoading() {
  return (
    <div className="bg-white min-h-screen py-10 sm:py-14">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="pb-8 border-b border-[#E8E6E1] max-w-3xl space-y-3">
          <Skeleton className="h-3 w-32 rounded" />
          <Skeleton className="h-10 w-80 rounded" />
          <Skeleton className="h-4 w-full rounded" />
        </div>
        <Skeleton className="h-16 w-full rounded-[10px]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="p-3.5 rounded-[8px] border border-[#E8E6E1] flex items-center gap-3.5">
              <Skeleton className="w-14 h-14 rounded-[6px] shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4 rounded" />
                <Skeleton className="h-3 w-1/2 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
