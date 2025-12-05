
import React from 'react';
import { PrismaStats } from '../types';

interface PrismaDiagramProps {
  stats: PrismaStats;
}

const PrismaBox: React.FC<{ title: string; count: number; color: string; subtext?: string }> = ({ title, count, color, subtext }) => (
  <div className={`border-2 ${color} bg-white p-3 rounded-lg shadow-sm w-56 flex flex-col items-center text-center z-10 relative`}>
    <span className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">{title}</span>
    <span className="text-2xl font-bold text-slate-800">{count}</span>
    {subtext && <span className="text-xs text-slate-400 mt-1">{subtext}</span>}
  </div>
);

const ArrowDown: React.FC = () => (
  <div className="h-8 w-0.5 bg-slate-300 my-1"></div>
);

export const PrismaDiagram: React.FC<PrismaDiagramProps> = ({ stats }) => {
  return (
    <div className="flex flex-col items-center p-8 bg-slate-50 rounded-xl border border-slate-200 w-full overflow-x-auto min-h-[600px]">
        <h3 className="text-lg font-semibold text-slate-700 mb-6">PRISMA Flow Diagram</h3>
        
        {/* Phase 1: Identification */}
        <div className="flex flex-col items-center">
            <PrismaBox title="Records Identified" count={stats.identified} color="border-blue-400" subtext="Databases" />
            <ArrowDown />
            
            {/* Phase 2: Screening 1 */}
            <div className="relative">
                 {/* Duplicates side box */}
                <div className="absolute left-full top-1/2 ml-6 flex items-center transform -translate-y-1/2">
                    <div className="w-6 h-0.5 bg-slate-300"></div>
                    <div className="border border-red-200 bg-red-50 p-2 rounded text-xs text-red-600 w-32 shadow-sm">
                        <strong>{stats.duplicatesRemoved}</strong> Duplicates removed
                    </div>
                </div>
                <PrismaBox title="Records Screened" count={stats.screened} color="border-indigo-400" subtext="Screening 1 (Title/Abstract)" />
            </div>
            <ArrowDown />

            <div className="relative">
                 {/* Excluded 1 side box */}
                <div className="absolute left-full top-1/2 ml-6 flex items-center transform -translate-y-1/2">
                    <div className="w-6 h-0.5 bg-slate-300"></div>
                    <div className="border border-red-200 bg-red-50 p-2 rounded text-xs text-red-600 w-32 shadow-sm">
                        <strong>{stats.excludedScreening1}</strong> Excluded (Screening 1)
                    </div>
                </div>
                <PrismaBox title="Eligible for Coding" count={stats.eligibleForCoding} color="border-purple-400" subtext="Qualitative Coding" />
            </div>
             <ArrowDown />

            {/* Phase 3: Screening 2 (Coding) */}
            <div className="relative">
                 {/* Excluded 2 side box */}
                 <div className="absolute left-full top-1/2 ml-6 flex items-center transform -translate-y-1/2">
                    <div className="w-6 h-0.5 bg-slate-300"></div>
                    <div className="border border-red-200 bg-red-50 p-2 rounded text-xs text-red-600 w-32 shadow-sm">
                        <strong>{stats.excludedScreening2}</strong> Excluded (Screening 2)
                    </div>
                </div>
                <PrismaBox title="Included Studies" count={stats.included} color="border-teal-500" subtext="Final Synthesis" />
            </div>
        </div>
    </div>
  );
};
