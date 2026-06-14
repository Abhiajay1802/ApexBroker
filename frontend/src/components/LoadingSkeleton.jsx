import React from 'react';

export const StockCardSkeleton = () => {
  return (
    <div className="glass-panel p-6 rounded-2xl animate-pulse space-y-4">
      <div className="flex justify-between items-start">
        <div className="space-y-2">
          <div className="h-6 w-16 bg-slate-800 rounded"></div>
          <div className="h-4 w-24 bg-slate-800 rounded"></div>
        </div>
        <div className="h-6 w-12 bg-slate-800 rounded"></div>
      </div>
      <div className="h-8 w-28 bg-slate-800 rounded"></div>
      <div className="h-12 w-full bg-slate-800 rounded-lg"></div>
      <div className="flex justify-between items-center pt-2">
        <div className="h-8 w-20 bg-slate-800 rounded"></div>
        <div className="h-8 w-8 bg-slate-800 rounded-full"></div>
      </div>
    </div>
  );
};

export const ChartSkeleton = () => {
  return (
    <div className="glass-panel p-6 rounded-2xl animate-pulse space-y-4 h-[400px]">
      <div className="flex justify-between items-center">
        <div className="space-y-2">
          <div className="h-6 w-36 bg-slate-800 rounded"></div>
          <div className="h-4 w-20 bg-slate-800 rounded"></div>
        </div>
        <div className="flex space-x-2">
          <div className="h-8 w-12 bg-slate-800 rounded"></div>
          <div className="h-8 w-12 bg-slate-800 rounded"></div>
        </div>
      </div>
      <div className="w-full h-[280px] bg-slate-800/50 rounded-xl flex items-center justify-center">
        <span className="text-slate-600">Simulating Market Data Stream...</span>
      </div>
    </div>
  );
};

export const PortfolioSkeleton = () => {
  return (
    <div className="glass-panel p-6 rounded-2xl animate-pulse space-y-6 h-[400px]">
      <div className="h-6 w-40 bg-slate-800 rounded"></div>
      <div className="space-y-3">
        <div className="h-4 w-28 bg-slate-800 rounded"></div>
        <div className="h-8 w-48 bg-slate-800 rounded"></div>
      </div>
      <div className="flex justify-between items-center pt-4 border-t border-slate-800">
        <div className="space-y-2 w-1/2">
          <div className="h-4 w-20 bg-slate-800 rounded"></div>
          <div className="h-6 w-24 bg-slate-800 rounded"></div>
        </div>
        <div className="h-28 w-28 bg-slate-800 rounded-full"></div>
      </div>
    </div>
  );
};

const LoadingSkeleton = () => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        <ChartSkeleton />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StockCardSkeleton />
          <StockCardSkeleton />
        </div>
      </div>
      <div className="space-y-6">
        <PortfolioSkeleton />
      </div>
    </div>
  );
};

export default LoadingSkeleton;
