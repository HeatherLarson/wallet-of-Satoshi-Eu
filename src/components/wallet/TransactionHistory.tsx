import { useMemo } from 'react';
import type { HistoryEntry } from 'coco-cashu-core';
import { ArrowDownLeft, ArrowUpRight, Zap, Loader2 } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

interface TransactionHistoryProps {
  entries: HistoryEntry[];
  isLoading: boolean;
  getCleanMintLabel: (mint: { name?: string; url: string }) => string;
}

export function TransactionHistory({ entries, isLoading, getCleanMintLabel }: TransactionHistoryProps) {
  const formatTime = (timestamp: number): string => {
    const date = new Date(timestamp * 1000);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffHours < 1) {
      const diffMins = Math.floor(diffMs / (1000 * 60));
      return diffMins <= 0 ? 'just now' : `${diffMins}m ago`;
    }
    if (diffHours < 24) {
      return `${diffHours}h ago`;
    }
    if (diffDays < 7) {
      return `${diffDays}d ago`;
    }
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const sortedEntries = useMemo(() => {
    return [...entries].sort((a, b) => b.createdAt - a.createdAt);
  }, [entries]);

  const getEntryDetails = (entry: HistoryEntry): {
    icon: typeof ArrowDownLeft;
    iconColor: string;
    bgColor: string;
    label: string;
    amount: number;
    isPositive: boolean;
  } => {
    switch (entry.type) {
      case 'mint':
        return {
          icon: ArrowDownLeft,
          iconColor: 'text-green-500',
          bgColor: 'bg-green-500/10',
          label: 'Received',
          amount: entry.amount,
          isPositive: true,
        };
      case 'melt':
        return {
          icon: ArrowUpRight,
          iconColor: 'text-orange-500',
          bgColor: 'bg-orange-500/10',
          label: 'Sent',
          amount: entry.amount,
          isPositive: false,
        };
      case 'send':
        return {
          icon: ArrowUpRight,
          iconColor: 'text-orange-500',
          bgColor: 'bg-orange-500/10',
          label: 'Token sent',
          amount: entry.amount,
          isPositive: false,
        };
      case 'receive':
        return {
          icon: ArrowDownLeft,
          iconColor: 'text-green-500',
          bgColor: 'bg-green-500/10',
          label: 'Token received',
          amount: entry.amount,
          isPositive: true,
        };
      default:
        return {
          icon: Zap,
          iconColor: 'text-primary',
          bgColor: 'bg-primary/10',
          label: 'Transaction',
          amount: entry.amount,
          isPositive: true,
        };
    }
  };

  if (isLoading && entries.length === 0) {
    return (
      <div className="flex-1 flex flex-col">
        <div className="flex items-center gap-2 px-4 py-3 border-y border-zinc-800/50">
          <span className="text-sm font-medium text-muted-foreground tracking-wide uppercase">History</span>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* History Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-y border-zinc-800/50">
        <span className="text-sm font-medium text-muted-foreground tracking-wide uppercase">History</span>
      </div>

      {/* History List */}
      {sortedEntries.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-16 text-center">
          <Zap className="h-16 w-16 text-zinc-800 mb-4" />
          <p className="text-muted-foreground">No transactions yet</p>
          <p className="text-muted-foreground/60 text-sm mt-1">
            Receive some sats to get started
          </p>
        </div>
      ) : (
        <ScrollArea className="flex-1">
          <div className="divide-y divide-zinc-800/50">
            {sortedEntries.map((entry, index) => {
              const details = getEntryDetails(entry);
              const Icon = details.icon;

              return (
                <div
                  key={`${entry.type}-${entry.createdAt}-${index}`}
                  className="flex items-center gap-4 px-4 py-4 hover:bg-zinc-900/50 transition-colors"
                >
                  {/* Icon */}
                  <div className={`flex-shrink-0 w-10 h-10 rounded-full ${details.bgColor} flex items-center justify-center`}>
                    <Icon className={`h-5 w-5 ${details.iconColor}`} />
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium">{details.label}</div>
                    <div className="text-sm text-muted-foreground truncate">
                      {formatTime(entry.createdAt)}
                    </div>
                  </div>

                  {/* Amount */}
                  <div className="text-right">
                    <div className={`font-bold tabular-nums ${details.isPositive ? 'text-green-400' : 'text-zinc-300'}`}>
                      {details.isPositive ? '+' : ''}{details.amount.toLocaleString()} sats
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}
