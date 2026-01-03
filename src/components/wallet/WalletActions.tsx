import { Button } from '@/components/ui/button';
import { ArrowDownLeft, ArrowUpRight, Scan } from 'lucide-react';

interface WalletActionsProps {
  onReceive: () => void;
  onSend: () => void;
  onScan?: () => void;
  disabled?: boolean;
}

export function WalletActions({ onReceive, onSend, onScan, disabled }: WalletActionsProps) {
  return (
    <div className="flex justify-center gap-4 px-4 pb-10">
      {/* Receive Button */}
      <Button
        onClick={onReceive}
        disabled={disabled}
        className="h-14 px-10 rounded-full bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-black font-bold text-lg shadow-lg shadow-amber-500/25 transition-all hover:shadow-xl hover:shadow-amber-500/30 hover:scale-[1.02] active:scale-[0.98]"
      >
        Receive
      </Button>

      {/* Send Button */}
      <Button
        onClick={onSend}
        disabled={disabled}
        variant="outline"
        className="h-14 px-10 rounded-full border-2 border-zinc-700 hover:border-zinc-500 bg-zinc-900/50 font-bold text-lg transition-all hover:scale-[1.02] active:scale-[0.98]"
      >
        <Scan className="h-5 w-5 mr-2" />
        Send
      </Button>

      {/* Optional Scan Button */}
      {onScan && (
        <Button
          onClick={onScan}
          disabled={disabled}
          variant="ghost"
          size="icon"
          className="h-14 w-14 rounded-full"
        >
          <Scan className="h-6 w-6" />
        </Button>
      )}
    </div>
  );
}
