import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowRight, X, Zap, Loader2 } from 'lucide-react';
import * as VisuallyHidden from '@radix-ui/react-visually-hidden';

interface SendDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sendInput: string;
  setSendInput: (value: string) => void;
  onProcessInput: () => void;
  pendingLightningAddress: string | null;
  setPendingLightningAddress: (value: string | null) => void;
  addressAmount: string;
  setAddressAmount: (value: string) => void;
  onSendToAddress: () => void;
  pendingInvoice: string | null;
  setPendingInvoice: (value: string | null) => void;
  decodedInvoiceAmount: number | null;
  setDecodedInvoiceAmount: (value: number | null) => void;
  onPayInvoice: () => void;
  isSending: boolean;
  isResolvingAddress: boolean;
  activeMintUrl: string | null;
  balance: number;
}

export function SendDrawer({
  open,
  onOpenChange,
  sendInput,
  setSendInput,
  onProcessInput,
  pendingLightningAddress,
  setPendingLightningAddress,
  addressAmount,
  setAddressAmount,
  onSendToAddress,
  pendingInvoice,
  setPendingInvoice,
  decodedInvoiceAmount,
  setDecodedInvoiceAmount,
  onPayInvoice,
  isSending,
  isResolvingAddress,
  activeMintUrl,
  balance,
}: SendDrawerProps) {
  const truncateAddress = (address: string): string => {
    if (address.length <= 24) return address;
    return `${address.slice(0, 10)}...${address.slice(-10)}`;
  };

  const truncateInvoice = (invoice: string): string => {
    if (invoice.length <= 20) return invoice;
    return `${invoice.slice(0, 8)}...${invoice.slice(-8)}`;
  };

  const handleReset = () => {
    setPendingLightningAddress(null);
    setPendingInvoice(null);
    setDecodedInvoiceAmount(null);
    setAddressAmount('');
    setSendInput('');
  };

  // Step 1: Input invoice or address
  const renderInputStep = () => (
    <div className="space-y-6">
      <p className="text-center text-muted-foreground">
        Enter a Lightning invoice or address
      </p>

      {!activeMintUrl && (
        <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg text-center">
          Please select a mint first
        </div>
      )}

      <div className="space-y-2">
        <Input
          placeholder="lnbc... or user@domain.com"
          value={sendInput}
          onChange={(e) => setSendInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && sendInput.trim() && activeMintUrl) {
              onProcessInput();
            }
          }}
          disabled={!activeMintUrl || isSending}
          className="h-14 text-center rounded-xl bg-muted/50 border-border/50 focus:border-primary"
        />
      </div>

      <Button
        onClick={onProcessInput}
        disabled={!sendInput.trim() || !activeMintUrl || isSending}
        className="w-full h-14 rounded-full text-lg font-semibold"
        variant="outline"
      >
        <ArrowRight className="h-5 w-5 mr-2" />
        Continue
      </Button>
    </div>
  );

  // Step 2a: Enter amount for Lightning address
  const renderAddressAmountStep = () => (
    <div className="space-y-6">
      {/* Address Badge */}
      <div className="flex items-center justify-center gap-2">
        <span className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/20 rounded-full">
          <Zap className="h-4 w-4 text-primary" />
          <span className="font-medium">{truncateAddress(pendingLightningAddress!)}</span>
        </span>
        <button
          onClick={handleReset}
          className="p-2 rounded-full hover:bg-muted transition-colors"
        >
          <X className="h-4 w-4 text-muted-foreground" />
        </button>
      </div>

      {/* Amount Input */}
      <div className="space-y-2">
        <div className="relative">
          <Input
            type="number"
            placeholder="Amount"
            value={addressAmount}
            onChange={(e) => setAddressAmount(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && addressAmount && activeMintUrl && !isSending) {
                onSendToAddress();
              }
            }}
            disabled={isSending || isResolvingAddress}
            className="h-16 text-center text-2xl font-semibold pr-16 rounded-xl bg-muted/50 border-border/50 focus:border-primary"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
            sats
          </span>
        </div>
        <div className="text-center text-xs text-muted-foreground">
          Available: {balance.toLocaleString()} sats
        </div>
      </div>

      {/* Quick Amount Buttons */}
      <div className="flex gap-2 justify-center">
        {[100, 500, 1000].map((amount) => (
          <Button
            key={amount}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setAddressAmount(amount.toString())}
            disabled={isSending || isResolvingAddress || amount > balance}
            className="rounded-full"
          >
            {amount}
          </Button>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setAddressAmount(Math.max(0, balance - 10).toString())}
          disabled={isSending || isResolvingAddress || balance <= 10}
          className="rounded-full"
        >
          Max
        </Button>
      </div>

      {/* Send Button */}
      <Button
        onClick={onSendToAddress}
        disabled={!addressAmount || !activeMintUrl || isSending || isResolvingAddress}
        className="w-full h-14 rounded-full text-lg font-bold bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-black shadow-lg shadow-amber-500/25 transition-all"
      >
        {isSending || isResolvingAddress ? (
          <>
            <Loader2 className="h-5 w-5 mr-2 animate-spin" />
            {isResolvingAddress ? 'Resolving...' : 'Sending...'}
          </>
        ) : (
          <>
            <Zap className="h-5 w-5 mr-2" />
            Send {addressAmount ? `${parseInt(addressAmount).toLocaleString()} sats` : ''}
          </>
        )}
      </Button>
    </div>
  );

  // Step 2b: Confirm invoice payment
  const renderInvoiceConfirmStep = () => (
    <div className="space-y-6">
      {/* Invoice Badge */}
      <div className="flex items-center justify-center gap-2">
        <span className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/20 rounded-full">
          <Zap className="h-4 w-4 text-primary" />
          <span className="font-mono text-sm">{truncateInvoice(pendingInvoice!)}</span>
        </span>
        <button
          onClick={handleReset}
          className="p-2 rounded-full hover:bg-muted transition-colors"
        >
          <X className="h-4 w-4 text-muted-foreground" />
        </button>
      </div>

      {/* Amount Display */}
      <div className="text-center space-y-2">
        <div className="text-5xl font-bold text-primary tabular-nums">
          {decodedInvoiceAmount?.toLocaleString()}
        </div>
        <div className="text-xl text-muted-foreground">sats</div>
        <div className="text-sm text-muted-foreground">
          Available: {balance.toLocaleString()} sats
        </div>
      </div>

      {/* Insufficient Balance Warning */}
      {decodedInvoiceAmount && decodedInvoiceAmount > balance && (
        <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg text-center">
          Insufficient balance
        </div>
      )}

      {/* Pay Button */}
      <Button
        onClick={onPayInvoice}
        disabled={!activeMintUrl || isSending || (decodedInvoiceAmount ? decodedInvoiceAmount > balance : false)}
        className="w-full h-14 rounded-full text-lg font-bold bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-black shadow-lg shadow-amber-500/25 transition-all"
      >
        {isSending ? (
          <>
            <Loader2 className="h-5 w-5 mr-2 animate-spin" />
            Paying...
          </>
        ) : (
          <>
            <Zap className="h-5 w-5 mr-2" />
            Pay Invoice
          </>
        )}
      </Button>
    </div>
  );

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-w-lg mx-auto">
        <DrawerHeader className="text-center pb-2">
          <DrawerTitle className="text-2xl font-bold">Send</DrawerTitle>
          <VisuallyHidden.Root asChild>
            <DrawerDescription>
              Send a Lightning payment
            </DrawerDescription>
          </VisuallyHidden.Root>
        </DrawerHeader>

        <div className="px-4 pb-8">
          {/* Render appropriate step */}
          {pendingInvoice && decodedInvoiceAmount ? (
            renderInvoiceConfirmStep()
          ) : pendingLightningAddress ? (
            renderAddressAmountStep()
          ) : (
            renderInputStep()
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
