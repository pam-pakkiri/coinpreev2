import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Stats cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => (
                    <div key={i} className="gecko-card p-4 border-l-4 border-l-border">
                        <div className="flex items-center justify-between mb-3">
                            <Skeleton className="h-5 w-5 rounded-md" />
                            <Skeleton className="h-5 w-16 rounded-full" />
                        </div>
                        <Skeleton className="h-9 w-16 rounded-md mb-2" />
                        <Skeleton className="h-3 w-32 rounded" />
                    </div>
                ))}
            </div>
            {/* Table */}
            <div className="gecko-card overflow-hidden">
                <div className="p-4 space-y-1">
                    {[...Array(12)].map((_, i) => (
                        <div key={i} className="flex items-center gap-4 px-2 py-3 border-b border-border/30 last:border-0">
                            <Skeleton className="h-4 w-6 rounded shrink-0" />
                            <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                            <div className="flex flex-col gap-1.5 flex-1">
                                <Skeleton className="h-3.5 w-24 rounded" />
                                <Skeleton className="h-3 w-16 rounded" />
                            </div>
                            <Skeleton className="h-5 w-12 rounded-full hidden sm:block" />
                            <div className="flex flex-col gap-1.5 items-end ml-auto">
                                <Skeleton className="h-3.5 w-20 rounded" />
                                <Skeleton className="h-3 w-14 rounded" />
                            </div>
                            <Skeleton className="h-3.5 w-16 rounded hidden md:block" />
                            <Skeleton className="h-6 w-10 rounded hidden lg:block" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
