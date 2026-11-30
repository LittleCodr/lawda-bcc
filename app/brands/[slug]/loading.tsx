import { Skeleton, ProductGridSkeleton } from "@/components/Skeleton";

export default function BrandLoading() {
  return (
    <div className="bg-white min-h-screen py-8 sm:py-12">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex items-center gap-2">
          <Skeleton className="h-3.5 w-12 rounded" />
          <span className="text-[#dddddd]">/</span>
          <Skeleton className="h-3.5 w-14 rounded" />
          <span className="text-[#dddddd]">/</span>
          <Skeleton className="h-3.5 w-28 rounded" />
        </div>

        <div className="bg-[#F7F6F3] border border-[#E8E6E1] rounded-[12px] p-6 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-9 space-y-3">
            <Skeleton className="h-3 w-36 rounded" />
            <Skeleton className="h-10 w-72 rounded" />
            <Skeleton className="h-4 w-full max-w-xl rounded" />
          </div>
          <div className="lg:col-span-3 flex lg:justify-end">
            <Skeleton className="w-28 h-28 sm:w-36 sm:h-36 rounded-[10px]" />
          </div>
        </div>

        <ProductGridSkeleton count={8} />
      </div>
    </div>
  );
}
