import { useState, useEffect, useCallback, useRef } from 'react';
import { useCashu } from '@/hooks/wallet/useCashu';
import { useMintManager, getCleanMintLabel } from '@/hooks/wallet/useMintManager';
import { useHistoryManager } from '@/hooks/wallet/useHistoryManager';
import { useQRCodeGenerator } from '@/hooks/useQRCodeGenerator';
import { useSatsToUsd } from '@/hooks/useExchangeRate';
import { useLightningAddress } from '@/hooks/useLightningAddress';
import { useToast } from '@/hooks/useToast';
import { decodeBolt11Amount, isValidBolt11Invoice } from '@/lib/bolt11Decoder';
import { isValidLightningAddress } from '@/lib/lightningAddress';
import { WalletHeader } from './WalletHeader';
import { WalletActions } from './WalletActions';
import { TransactionHistory } from './TransactionHistory';
import { ReceiveDrawer } from './ReceiveDrawer';
import { SendDrawer } from './SendDrawer';
import { MintSelector } from './MintSelector';
import { QRModal } from '@/components/ui/qr-modal';
import { Loader2, Zap } from 'lucide-react';

export function Wallet() {
  const { toast } = useToast();
  const { generateQRCode } = useQRCodeGenerator();
  const { getInvoice, isLoading: isResolvingAddress } = useLightningAddress();

  // Initialize Cashu wallet
  const {
    coco,
    repositories,
    balances,
    mints,
    totalBalance,
    isInitialized,
    isLoading: isWalletLoading,
    error: walletError,
    refreshMints,
    getEncodedToken,
  } = useCashu();

  // Mint management
  const {
    activeMintUrl,
    setActiveMintUrl,
    mintUrl,
    setMintUrl,
    handleAddMint,
    handleRemoveMintClick,
    handleConfirmRemoveMint,
    mintToRemove,
    showRemoveMintModal,
    setShowRemoveMintModal,
  } = useMintManager({ coco, mints, repositories, refreshMints });

  // History management
  const {
    historyEntries,
    isLoadingHistory,
    loadHistory,
  } = useHistoryManager({ coco, isInitialized });

  // Auto-select first mint when available
  useEffect(() => {
    if (mints.length > 0 && !activeMintUrl) {
      setActiveMintUrl(mints[0].url);
    }
  }, [mints, activeMintUrl, setActiveMintUrl]);

  // UI state
  const [showReceiveDrawer, setShowReceiveDrawer] = useState(false);
  const [showSendDrawer, setShowSendDrawer] = useState(false);

  // Receive state
  const [receiveAmount, setReceiveAmount] = useState('');
  const [isCreatingInvoice, setIsCreatingInvoice] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [currentInvoice, setCurrentInvoice] = useState<{
    quoteId: string;
    mintUrl: string;
    amount: number;
    invoice: string;
    qrCodeUrl: string;
    expiry: number;
  } | null>(null);

  // Send state
  const [sendInput, setSendInput] = useState('');
  const [pendingLightningAddress, setPendingLightningAddress] = useState<string | null>(null);
  const [addressAmount, setAddressAmount] = useState('');
  const [pendingInvoice, setPendingInvoice] = useState<string | null>(null);
  const [decodedInvoiceAmount, setDecodedInvoiceAmount] = useState<number | null>(null);
  const [isSending, setIsSending] = useState(false);

  // Track invoice quote subscription
  const mintQuoteUnsubscribeRef = useRef<(() => void) | null>(null);

  // USD equivalent
  const usdValue = useSatsToUsd(totalBalance);

  // Get balance for a specific mint
  const getMintBalance = useCallback((mintUrl: string) => {
    return balances[mintUrl] || 0;
  }, [balances]);

  // Reset receive state
  const resetReceiveState = useCallback(() => {
    setReceiveAmount('');
    setCurrentInvoice(null);
    setShowInvoiceModal(false);
    if (mintQuoteUnsubscribeRef.current) {
      mintQuoteUnsubscribeRef.current();
      mintQuoteUnsubscribeRef.current = null;
    }
  }, []);

  // Reset send state
  const resetSendState = useCallback(() => {
    setSendInput('');
    setPendingLightningAddress(null);
    setAddressAmount('');
    setPendingInvoice(null);
    setDecodedInvoiceAmount(null);
  }, []);

  // Handle receive drawer close
  const handleReceiveDrawerClose = useCallback((open: boolean) => {
    setShowReceiveDrawer(open);
    if (!open) {
      resetReceiveState();
    }
  }, [resetReceiveState]);

  // Handle send drawer close
  const handleSendDrawerClose = useCallback((open: boolean) => {
    setShowSendDrawer(open);
    if (!open) {
      resetSendState();
    }
  }, [resetSendState]);

  // Create Lightning invoice (receive)
  const handleCreateInvoice = useCallback(async () => {
    if (!coco || !receiveAmount || !activeMintUrl) return;

    const amount = parseInt(receiveAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({ variant: 'destructive', title: 'Invalid Amount', description: 'Please enter a valid amount' });
      return;
    }

    setIsCreatingInvoice(true);

    try {
      const quote = await coco.quotes.createMintQuote(activeMintUrl, amount);
      const qrCodeUrl = await generateQRCode(quote.request);

      setCurrentInvoice({
        quoteId: quote.quote,
        mintUrl: activeMintUrl,
        amount,
        invoice: quote.request,
        qrCodeUrl,
        expiry: quote.expiry,
      });

      setShowInvoiceModal(true);
      setReceiveAmount('');
      setShowReceiveDrawer(false);

      // Listen for payment
      if (mintQuoteUnsubscribeRef.current) {
        mintQuoteUnsubscribeRef.current();
      }

      const quoteId = quote.quote;
      const invoiceAmount = amount;

      const unsubscribe = coco.on('mint-quote:redeemed', (payload: unknown) => {
        const redeemedQuote = payload as { quoteId?: string };
        if (redeemedQuote.quoteId === quoteId) {
          toast({ title: 'Payment Received!', description: `+${invoiceAmount.toLocaleString()} sats` });
          setShowInvoiceModal(false);
          setCurrentInvoice(null);
          mintQuoteUnsubscribeRef.current = null;
          unsubscribe();
          loadHistory();
        }
      });

      mintQuoteUnsubscribeRef.current = unsubscribe;
    } catch (err) {
      toast({ variant: 'destructive', title: 'Failed', description: err instanceof Error ? err.message : 'Failed to create invoice' });
    } finally {
      setIsCreatingInvoice(false);
    }
  }, [coco, receiveAmount, activeMintUrl, generateQRCode, toast, loadHistory]);

  // Process send input
  const handleProcessSendInput = useCallback(() => {
    const input = sendInput.trim();
    if (!input) return;

    // Check if it's a Lightning address
    if (isValidLightningAddress(input)) {
      setPendingLightningAddress(input);
      setSendInput('');
      return;
    }

    // Check if it's a Lightning invoice
    if (isValidBolt11Invoice(input)) {
      const amount = decodeBolt11Amount(input);
      if (amount) {
        setPendingInvoice(input);
        setDecodedInvoiceAmount(amount);
        setSendInput('');
        return;
      } else {
        toast({ variant: 'destructive', title: 'Invalid Invoice', description: 'Could not decode invoice amount' });
        setSendInput('');
        return;
      }
    }

    toast({ variant: 'destructive', title: 'Invalid Input', description: 'Enter a Lightning invoice (lnbc...) or address (user@domain.com)' });
  }, [sendInput, toast]);

  // Send to Lightning address
  const handleSendToAddress = useCallback(async () => {
    if (!coco || !pendingLightningAddress || !addressAmount || !activeMintUrl) return;

    const amount = parseInt(addressAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({ variant: 'destructive', title: 'Invalid Amount', description: 'Please enter a valid amount' });
      return;
    }

    setIsSending(true);

    try {
      // Get invoice from Lightning address
      const invoice = await getInvoice({
        lightningAddress: pendingLightningAddress,
        amountSats: amount,
      });

      // Create and pay melt quote
      const meltQuote = await coco.quotes.createMeltQuote(activeMintUrl, invoice);
      await coco.quotes.payMeltQuote(activeMintUrl, meltQuote.quote);

      toast({ title: 'Payment Sent!', description: `-${amount.toLocaleString()} sats to ${pendingLightningAddress}` });
      setShowSendDrawer(false);
      resetSendState();
      loadHistory();
    } catch (err) {
      toast({ variant: 'destructive', title: 'Payment Failed', description: err instanceof Error ? err.message : 'Unknown error' });
    } finally {
      setIsSending(false);
    }
  }, [coco, pendingLightningAddress, addressAmount, activeMintUrl, getInvoice, toast, resetSendState, loadHistory]);

  // Pay Lightning invoice
  const handlePayInvoice = useCallback(async () => {
    if (!coco || !pendingInvoice || !activeMintUrl) return;

    setIsSending(true);

    try {
      const meltQuote = await coco.quotes.createMeltQuote(activeMintUrl, pendingInvoice);
      await coco.quotes.payMeltQuote(activeMintUrl, meltQuote.quote);

      toast({ title: 'Invoice Paid!', description: `-${decodedInvoiceAmount?.toLocaleString()} sats` });
      setShowSendDrawer(false);
      resetSendState();
      loadHistory();
    } catch (err) {
      toast({ variant: 'destructive', title: 'Payment Failed', description: err instanceof Error ? err.message : 'Unknown error' });
    } finally {
      setIsSending(false);
    }
  }, [coco, pendingInvoice, activeMintUrl, decodedInvoiceAmount, toast, resetSendState, loadHistory]);

  // Loading state
  if (isWalletLoading && !isInitialized) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <Zap className="h-16 w-16 text-primary animate-pulse" />
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Initializing wallet...</span>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (walletError) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <div className="text-center space-y-4">
          <Zap className="h-16 w-16 text-destructive mx-auto" />
          <h1 className="text-xl font-bold">Wallet Error</h1>
          <p className="text-muted-foreground">{walletError.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header with branding and mint selector */}
      <header className="flex items-center justify-between px-4 py-4">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Zap className="h-7 w-7 text-yellow-400" fill="currentColor" />
          </div>
          <span className="font-bold text-xl tracking-tight italic">
            <span className="bg-gradient-to-r from-yellow-400 to-amber-400 bg-clip-text text-transparent">WALLET</span>
            <span className="text-muted-foreground text-sm font-normal ml-1 not-italic">of</span>
            <span className="bg-gradient-to-r from-yellow-400 to-amber-400 bg-clip-text text-transparent ml-1">SATOSHI</span>
          </span>
        </div>
        <MintSelector
          mints={mints}
          activeMintUrl={activeMintUrl}
          onSelectMint={setActiveMintUrl}
          getMintBalance={getMintBalance}
          getCleanMintLabel={getCleanMintLabel}
          mintUrl={mintUrl}
          setMintUrl={setMintUrl}
          onAddMint={handleAddMint}
          onRemoveMint={handleRemoveMintClick}
          mintToRemove={mintToRemove}
          showRemoveMintModal={showRemoveMintModal}
          setShowRemoveMintModal={setShowRemoveMintModal}
          onConfirmRemoveMint={handleConfirmRemoveMint}
        />
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {/* Balance Display */}
        <WalletHeader
          totalBalance={totalBalance}
          usdValue={usdValue}
        />

        {/* Action Buttons */}
        <WalletActions
          onReceive={() => setShowReceiveDrawer(true)}
          onSend={() => setShowSendDrawer(true)}
          disabled={!activeMintUrl}
        />

        {/* Transaction History */}
        <TransactionHistory
          entries={historyEntries}
          isLoading={isLoadingHistory}
          getCleanMintLabel={getCleanMintLabel}
        />
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-zinc-600">
        <a
          href="https://shakespeare.diy"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-zinc-400 transition-colors"
        >
          Vibed with Shakespeare
        </a>
      </footer>

      {/* Receive Drawer */}
      <ReceiveDrawer
        open={showReceiveDrawer}
        onOpenChange={handleReceiveDrawerClose}
        receiveAmount={receiveAmount}
        setReceiveAmount={setReceiveAmount}
        onCreateInvoice={handleCreateInvoice}
        isCreating={isCreatingInvoice}
        activeMintUrl={activeMintUrl}
      />

      {/* Send Drawer */}
      <SendDrawer
        open={showSendDrawer}
        onOpenChange={handleSendDrawerClose}
        sendInput={sendInput}
        setSendInput={setSendInput}
        onProcessInput={handleProcessSendInput}
        pendingLightningAddress={pendingLightningAddress}
        setPendingLightningAddress={setPendingLightningAddress}
        addressAmount={addressAmount}
        setAddressAmount={setAddressAmount}
        onSendToAddress={handleSendToAddress}
        pendingInvoice={pendingInvoice}
        setPendingInvoice={setPendingInvoice}
        decodedInvoiceAmount={decodedInvoiceAmount}
        setDecodedInvoiceAmount={setDecodedInvoiceAmount}
        onPayInvoice={handlePayInvoice}
        isSending={isSending}
        isResolvingAddress={isResolvingAddress}
        activeMintUrl={activeMintUrl}
        balance={activeMintUrl ? getMintBalance(activeMintUrl) : 0}
      />

      {/* Invoice QR Modal */}
      {currentInvoice && (
        <QRModal
          isOpen={showInvoiceModal}
          onClose={() => {
            setShowInvoiceModal(false);
            setCurrentInvoice(null);
          }}
          title="Lightning Invoice"
          description={`Receive ${currentInvoice.amount.toLocaleString()} sats`}
          qrCodeUrl={currentInvoice.qrCodeUrl}
          content={currentInvoice.invoice}
          icon="zap"
          expiryTimestamp={currentInvoice.expiry}
          onExpiry={() => {
            toast({ variant: 'destructive', title: 'Invoice Expired', description: 'Please create a new invoice' });
          }}
        />
      )}
    </div>
  );
}
