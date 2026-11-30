import React from "react";

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`fc-shimmer-sweep rounded-md ${className}`}
      aria-hidden="true"
    />
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col h-full bg-white border border-[#E8E6E1] rounded-[8px] overflow-hidden shadow-luxury">
      <div className="aspect-[4/5] w-full fc-shimmer-sweep" />
      <div className="flex-1 flex flex-col p-3.5 sm:p-4 space-y-2.5">
        <Skeleton className="h-3 w-20 rounded" />
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-full rounded" />
          <Skeleton className="h-4 w-3/4 rounded" />
        </div>
        <Skeleton className="h-3 w-1/2 rounded" />
        <div className="pt-2 flex items-baseline gap-2">
          <Skeleton className="h-5 w-20 rounded" />
          <Skeleton className="h-3.5 w-14 rounded" />
        </div>
        <Skeleton className="h-8 w-full rounded-[6px] mt-1" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className="bg-white min-h-screen pt-8 pb-32">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 mb-6">
          <Skeleton className="h-3.5 w-12 rounded" />
          <span className="text-[#dddddd]">/</span>
          <Skeleton className="h-3.5 w-20 rounded" />
          <span className="text-[#dddddd]">/</span>
          <Skeleton className="h-3.5 w-36 rounded" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <Skeleton className="aspect-square w-full rounded-[10px] border border-[#E8E6E1]" />
            <div className="flex gap-2.5">
              <Skeleton className="w-[74px] h-[74px] rounded-[8px]" />
              <Skeleton className="w-[74px] h-[74px] rounded-[8px]" />
              <Skeleton className="w-[74px] h-[74px] rounded-[8px]" />
              <Skeleton className="w-[74px] h-[74px] rounded-[8px]" />
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-32 rounded" />
              <div className="flex gap-2">
                <Skeleton className="w-9 h-9 rounded-full" />
                <Skeleton className="w-9 h-9 rounded-full" />
              </div>
            </div>

            <div className="space-y-2">
              <Skeleton className="h-9 w-5/6 rounded" />
              <Skeleton className="h-4 w-full rounded" />
              <div className="flex gap-2 pt-1">
                <Skeleton className="h-6 w-20 rounded" />
                <Skeleton className="h-6 w-16 rounded" />
                <Skeleton className="h-6 w-16 rounded" />
              </div>
            </div>

            <div className="p-5 rounded-[10px] border border-[#E8E6E1] bg-[#FAF9F6] space-y-3">
              <div className="flex items-baseline gap-3">
                <Skeleton className="h-8 w-28 rounded" />
                <Skeleton className="h-5 w-20 rounded" />
              </div>
              <Skeleton className="h-3.5 w-48 rounded" />
              <Skeleton className="h-4 w-full rounded" />
            </div>

            <div className="space-y-2">
              <Skeleton className="h-3.5 w-28 rounded" />
              <div className="flex gap-2">
                <Skeleton className="h-10 w-28 rounded-[6px]" />
                <Skeleton className="h-10 w-28 rounded-[6px]" />
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div className="flex gap-3">
                <Skeleton className="h-12 w-28 rounded-[6px]" />
                <Skeleton className="h-12 flex-1 rounded-[6px]" />
              </div>
              <Skeleton className="h-13 w-full rounded-[6px]" />
            </div>

            <Skeleton className="h-16 w-full rounded-[8px]" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CheckoutSkeleton() {
  return (
    <div className="bg-white min-h-screen pt-10 pb-36 sm:py-14">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-7">
            <div className="bg-white p-6 sm:p-10 border border-[#E8E6E1] rounded-[12px] shadow-luxury space-y-6">
              <div className="space-y-2">
                <Skeleton className="h-3 w-40 rounded" />
                <Skeleton className="h-9 w-56 rounded" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Skeleton className="h-3 w-20 rounded" />
                  <Skeleton className="h-10 w-full rounded-[6px]" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-3 w-24 rounded" />
                  <Skeleton className="h-10 w-full rounded-[6px]" />
                </div>
              </div>

              <div className="space-y-2">
                <Skeleton className="h-3 w-28 rounded" />
                <Skeleton className="h-10 w-full rounded-[6px]" />
              </div>

              <div className="space-y-2">
                <Skeleton className="h-3 w-28 rounded" />
                <Skeleton className="h-10 w-full rounded-[6px]" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <Skeleton className="h-10 w-full rounded-[6px]" />
                <Skeleton className="h-10 w-full rounded-[6px]" />
                <Skeleton className="h-10 w-full rounded-[6px]" />
              </div>

              <div className="pt-5 border-t border-[#E8E6E1] space-y-3">
                <Skeleton className="h-6 w-40 rounded" />
                <Skeleton className="h-16 w-full rounded-[8px]" />
              </div>

              <div className="pt-5 border-t border-[#E8E6E1] space-y-3">
                <Skeleton className="h-6 w-40 rounded" />
                <Skeleton className="h-16 w-full rounded-[8px]" />
              </div>

              <Skeleton className="h-13 w-full rounded-[6px]" />
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white p-8 border border-[#E8E6E1] rounded-[10px] sticky top-32 space-y-6">
              <Skeleton className="h-7 w-40 rounded" />
              <div className="space-y-4">
                {[0, 1].map((idx) => (
                  <div key={idx} className="flex gap-4 items-center">
                    <Skeleton className="w-20 h-20 rounded-[6px] shrink-0" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-3/4 rounded" />
                      <Skeleton className="h-3 w-1/2 rounded" />
                      <Skeleton className="h-4 w-20 rounded" />
                    </div>
                  </div>
                ))}
              </div>
              <div className="space-y-2 pt-4 border-t border-[#E8E6E1]">
                <Skeleton className="h-3 w-24 rounded" />
                <div className="flex gap-2">
                  <Skeleton className="h-10 flex-1 rounded-xl" />
                  <Skeleton className="h-10 w-24 rounded-lg" />
                </div>
              </div>
              <div className="space-y-3 pt-4 border-t border-[#E8E6E1]">
                <div className="flex justify-between">
                  <Skeleton className="h-4 w-20 rounded" />
                  <Skeleton className="h-4 w-16 rounded" />
                </div>
                <div className="flex justify-between">
                  <Skeleton className="h-4 w-20 rounded" />
                  <Skeleton className="h-4 w-24 rounded" />
                </div>
                <div className="flex justify-between pt-3 border-t border-[#E8E6E1]">
                  <Skeleton className="h-6 w-20 rounded" />
                  <Skeleton className="h-6 w-24 rounded" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TrackSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading shipment details">
      <div className="rounded-[16px] bg-[#141210] p-6 sm:p-8 border-b-4 border-[#9A7953] space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div className="space-y-2">
            <div className="h-4 w-36 rounded bg-white/15 animate-pulse" />
            <div className="h-7 w-52 rounded bg-white/20 animate-pulse" />
            <div className="h-3.5 w-64 rounded bg-white/10 animate-pulse" />
          </div>
          <div className="space-y-2">
            <div className="h-3 w-36 rounded bg-white/10 animate-pulse" />
            <div className="h-7 w-40 rounded bg-white/20 animate-pulse" />
          </div>
        </div>
        <div className="flex justify-between items-center gap-4">
          <div className="h-9 w-48 rounded bg-white/15 animate-pulse" />
          <div className="h-9 w-44 rounded bg-white/15 animate-pulse" />
        </div>
      </div>

      <div className="bg-white border border-[#E8E6E1] rounded-[16px] p-6 sm:p-8 space-y-6">
        <Skeleton className="h-4 w-48 rounded" />
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="w-9 h-9 rounded-full" />
              <Skeleton className="h-4 w-28 rounded" />
              <Skeleton className="h-3 w-36 rounded" />
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#E8E6E1] rounded-[16px] p-6 sm:p-8 space-y-4">
        <Skeleton className="h-4 w-44 rounded" />
        <div className="flex items-center gap-3.5 p-3 rounded-[8px] border border-[#E8E6E1]">
          <Skeleton className="w-14 h-14 rounded-[6px] shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3 rounded" />
            <Skeleton className="h-3 w-1/3 rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function AccountSkeleton() {
  return (
    <div className="bg-[#F7F6F3] min-h-screen py-10 sm:py-16">
      <div className="mx-auto max-w-[1040px] px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="rounded-[12px] bg-[#141210] p-6 sm:p-8 border-b-[3px] border-[#9A7953] flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-2.5">
            <div className="h-3 w-44 rounded bg-white/15 animate-pulse" />
            <div className="h-9 w-56 rounded bg-white/20 animate-pulse" />
            <div className="h-4 w-48 rounded bg-white/10 animate-pulse" />
          </div>
          <div className="h-10 w-28 rounded-[6px] bg-white/15 animate-pulse" />
        </div>

        <div className="flex gap-8 border-b border-[#E8E6E1] pb-3.5">
          <Skeleton className="h-4 w-16 rounded" />
          <Skeleton className="h-4 w-20 rounded" />
          <Skeleton className="h-4 w-28 rounded" />
        </div>

        <div className="bg-white border border-[#E8E6E1] rounded-[12px] p-6 sm:p-10 space-y-6">
          <Skeleton className="h-7 w-60 rounded" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Skeleton className="h-14 w-full rounded" />
            <Skeleton className="h-14 w-full rounded" />
            <Skeleton className="h-14 w-full rounded" />
            <Skeleton className="h-14 w-full rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CartSkeleton() {
  return (
    <div className="bg-white min-h-[70vh] py-10 sm:py-14">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="pb-6 border-b border-[#E8E6E1] space-y-2">
          <Skeleton className="h-3 w-24 rounded" />
          <Skeleton className="h-10 w-64 rounded" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-8 space-y-4">
            <Skeleton className="h-14 w-full rounded-[8px]" />
            <div className="border border-[#E8E6E1] rounded-[10px] p-5 space-y-5">
              {[0, 1].map((i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="w-24 h-24 rounded-[8px] shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-3/4 rounded" />
                    <Skeleton className="h-3.5 w-1/3 rounded" />
                  </div>
                  <Skeleton className="h-9 w-24 rounded-[6px]" />
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-4 bg-[#F7F6F3] border border-[#E8E6E1] rounded-[12px] p-6 space-y-4">
            <Skeleton className="h-7 w-40 rounded" />
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-8 w-full rounded" />
            <Skeleton className="h-12 w-full rounded-[6px]" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function SearchResultsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-4" aria-label="Searching catalog">
      <div className="fc-progress-track">
        <div className="fc-progress-bar" />
      </div>
      <div className="divide-y divide-[#E8E6E1] border border-[#E8E6E1] rounded-[8px] overflow-hidden">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-3.5 p-3">
            <Skeleton className="w-14 h-14 rounded-[6px] shrink-0" />
            <div className="flex-1 space-y-1.5 min-w-0">
              <Skeleton className="h-3 w-28 rounded" />
              <Skeleton className="h-4 w-3/4 rounded" />
              <Skeleton className="h-3 w-1/2 rounded" />
            </div>
            <Skeleton className="h-4 w-16 rounded shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ReviewListSkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading reviews">
      {[0, 1].map((i) => (
        <div key={i} className="p-5 rounded-[10px] border border-[#E8E6E1] bg-white space-y-2.5">
          <div className="flex justify-between">
            <Skeleton className="h-4 w-24 rounded" />
            <Skeleton className="h-3 w-20 rounded" />
          </div>
          <Skeleton className="h-4 w-48 rounded" />
          <Skeleton className="h-3.5 w-full rounded" />
          <Skeleton className="h-3.5 w-2/3 rounded" />
        </div>
      ))}
    </div>
  );
}

export function CategoryPillsSkeleton() {
  return (
    <div className="flex gap-2 overflow-x-auto py-2 no-scrollbar">
      {Array.from({ length: 8 }).map((_, i) => (
        <Skeleton key={i} className="h-9 w-28 rounded-full shrink-0" />
      ))}
    </div>
  );
}
