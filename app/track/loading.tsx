import { Skeleton, TrackSkeleton } from "@/components/Skeleton";

export default function TrackLoading() {
  return (
    <div className="bg-[#FAF9F6] min-h-screen py-10 sm:py-16">
      <div className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-3">
          <Skeleton className="h-7 w-56 mx-auto rounded-full" />
          <Skeleton className="h-11 w-72 mx-auto rounded" />
          <Skeleton className="h-4 w-96 max-w-full mx-auto rounded" />
        </div>
        <Skeleton className="h-32 w-full rounded-[16px]" />
        <TrackSkeleton />
      </div>
    </div>
  );
}
