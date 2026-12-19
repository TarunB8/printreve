import React from 'react';

export function ProductSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          aria-hidden="true"
          className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-3.5 sm:p-4 animate-pulse space-y-3"
        >
          <div className="w-full aspect-square rounded-xl bg-[#F7F5F0]" />
          <div className="h-4 w-3/4 rounded bg-[#E5E7EB]" />
          <div className="h-3 w-1/2 rounded bg-[#F7F5F0]" />
          <div className="flex gap-1.5 pt-1">
            <div className="w-4 h-4 rounded-full bg-[#E5E7EB]" />
            <div className="w-4 h-4 rounded-full bg-[#E5E7EB]" />
            <div className="w-4 h-4 rounded-full bg-[#E5E7EB]" />
          </div>
          <div className="pt-3 border-t border-[#E5E7EB] flex gap-2">
            <div className="h-9 flex-1 rounded-xl bg-[#E5E7EB]" />
            <div className="h-9 flex-1 rounded-xl bg-[#F7F5F0]" />
          </div>
        </div>
      ))}
    </div>
  );
}
