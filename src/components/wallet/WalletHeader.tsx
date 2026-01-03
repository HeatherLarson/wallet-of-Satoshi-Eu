interface WalletHeaderProps {
  totalBalance: number;
  usdValue: number | null;
}

export function WalletHeader({ totalBalance, usdValue }: WalletHeaderProps) {
  const formatBalance = (sats: number): string => {
    return sats.toLocaleString();
  };

  const formatUsd = (usd: number): string => {
    return usd.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
  };

  return (
    <div className="flex flex-col items-center justify-center py-20 px-4">
      {/* Balance Display */}
      <div className="text-center space-y-4">
        {/* Main Balance */}
        <div className="flex items-baseline justify-center gap-3">
          <span className="text-6xl sm:text-7xl font-bold tabular-nums tracking-tight bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 bg-clip-text text-transparent drop-shadow-sm">
            {formatBalance(totalBalance)}
          </span>
          <span className="text-2xl sm:text-3xl font-medium text-muted-foreground">
            sats
          </span>
        </div>

        {/* USD Equivalent */}
        {usdValue !== null && (
          <div className="text-lg text-muted-foreground">
            about ${formatUsd(usdValue)}
          </div>
        )}
      </div>
    </div>
  );
}
