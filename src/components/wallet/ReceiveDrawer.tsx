import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Zap, Loader2 } from 'lucide-react';
import * as VisuallyHidden from '@radix-ui/react-visually-hidden';

interface ReceiveDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  receiveAmount: string;
  setReceiveAmount: (value: string) => void;
  onCreateInvoice: () => void;
  isCreating: boolean;
  activeMintUrl: string | null;
}

export function ReceiveDrawer({
  open,
  onOpenChange,
  receiveAmount,
  setReceiveAmount,
  onCreateInvoice,
  isCreating,
  activeMintUrl,
}: ReceiveDrawerProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (receiveAmount && activeMintUrl && !isCreating) {
      onCreateInvoice();
    }
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-w-lg mx-auto">
        <DrawerHeader className="text-center pb-2">
          <DrawerTitle className="text-2xl font-bold">Receive</DrawerTitle>
          <VisuallyHidden.Root asChild>
            <DrawerDescription>
              Create a Lightning invoice to receive payments
            </DrawerDescription>
          </VisuallyHidden.Root>
        </DrawerHeader>

        <form onSubmit={handleSubmit} className="px-4 pb-8 space-y-6">
          <p className="text-center text-muted-foreground">
            Create a Lightning invoice to receive sats
          </p>

          {!activeMintUrl && (
            <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg text-center">
              Please select a mint first
            </div>
          )}

          {/* Amount Input */}
          <div className="space-y-2">
            <div className="relative">
              <Input
                type="number"
                placeholder="Amount"
                value={receiveAmount}
                onChange={(e) => setReceiveAmount(e.target.value)}
                disabled={!activeMintUrl || isCreating}
                className="h-16 text-center text-2xl font-semibold pr-16 rounded-xl bg-muted/50 border-border/50 focus:border-primary"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
                sats
              </span>
            </div>
          </div>

          {/* Quick Amount Buttons */}
          <div className="flex gap-2 justify-center">
            {[100, 500, 1000, 5000].map((amount) => (
              <Button
                key={amount}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setReceiveAmount(amount.toString())}
                disabled={!activeMintUrl || isCreating}
                className="rounded-full"
              >
                {amount >= 1000 ? `${amount / 1000}k` : amount}
              </Button>
            ))}
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={!receiveAmount || !activeMintUrl || isCreating}
            className="w-full h-14 rounded-full text-lg font-bold bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-black shadow-lg shadow-amber-500/25 transition-all"
          >
            {isCreating ? (
              <>
                <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Zap className="h-5 w-5 mr-2" />
                Create Invoice
              </>
            )}
          </Button>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
