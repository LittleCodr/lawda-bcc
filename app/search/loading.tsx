import { Skeleton, ProductGridSkeleton } from "@/components/Skeleton";

export default function SearchLoading() {
  return (
    <div className="bg-white min-h-screen py-8 sm:py-12">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="bg-[#F7F6F3] border border-[#E8E6E1] rounded-[10px] p-6 sm:p-8 space-y-4">
          <Skeleton className="h-3 w-28 rounded" />
          <Skeleton className="h-10 w-72 rounded" />
          <div className="flex gap-3 max-w-2xl">
            <Skeleton className="h-11 flex-1 rounded-[6px]" />
            <Skeleton className="h-11 w-36 rounded-[6px]" />
          </div>
        </div>
        <ProductGridSkeleton count={8} />
      </div>
    </div>
  );
}
