import React from 'react';

interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '' }) => {
  return (
    <div className={`animate-pulse bg-slate-100 rounded-2xl ${className}`} />
  );
};

export const DashboardSkeleton: React.FC = () => {
  return (
    <div className="flex flex-col gap-6 w-full font-sans">
      {/* Hero Welcome banner Skeleton */}
      <Skeleton className="h-44 w-full" />

      {/* Grid quick actions */}
      <div className="grid grid-cols-2 gap-4">
        <Skeleton className="h-28 rounded-3xl" />
        <Skeleton className="h-28 rounded-3xl" />
        <Skeleton className="h-28 rounded-3xl" />
        <Skeleton className="h-28 rounded-3xl" />
      </div>

      {/* Active Journey Tracker Skeleton */}
      <Skeleton className="h-32 w-full rounded-3xl" />

      {/* Carousel safety tips */}
      <div className="flex flex-col gap-3">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-28 w-full rounded-3xl" />
      </div>

      {/* Recent Activities */}
      <div className="flex flex-col gap-3">
        <Skeleton className="h-5 w-32" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      </div>
    </div>
  );
};

export const ProfileSkeleton: React.FC = () => {
  return (
    <div className="flex flex-col gap-6 w-full font-sans">
      {/* Profile Header card */}
      <div className="flex flex-col items-center p-6 border border-[#FFD6A5]/25 bg-white rounded-3xl gap-4">
        <Skeleton className="w-24 h-24 rounded-full" />
        <div className="flex flex-col items-center gap-1.5 w-full">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>

      {/* Info fields */}
      <div className="flex flex-col gap-4">
        <Skeleton className="h-5 w-28" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
        <Skeleton className="h-24" />
      </div>

      {/* Addresses fields */}
      <div className="flex flex-col gap-4">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
      </div>
    </div>
  );
};

export const ContactListSkeleton: React.FC = () => {
  return (
    <div className="flex flex-col gap-3 w-full">
      <Skeleton className="h-12 w-full" />
      <div className="flex flex-col gap-3 mt-2">
        {[1, 2, 3].map((n) => (
          <div key={n} className="flex items-center gap-4 p-4 border border-[#FFD6A5]/25 bg-white rounded-2xl">
            <Skeleton className="w-12 h-12 rounded-full" />
            <div className="flex-1 flex flex-col gap-2">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3.5 w-20" />
            </div>
            <Skeleton className="w-8 h-8 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
};
