import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ChevronDown, Check, Plus, Trash2, Server } from 'lucide-react';

interface Mint {
  url: string;
  name?: string;
}

interface MintSelectorProps {
  mints: Mint[];
  activeMintUrl: string | null;
  onSelectMint: (url: string | null) => void;
  getMintBalance: (url: string) => number;
  getCleanMintLabel: (mint: Mint) => string;
  mintUrl: string;
  setMintUrl: (url: string) => void;
  onAddMint: () => void;
  onRemoveMint: (mint: Mint) => void;
  mintToRemove: Mint | null;
  showRemoveMintModal: boolean;
  setShowRemoveMintModal: (show: boolean) => void;
  onConfirmRemoveMint: () => void;
}

export function MintSelector({
  mints,
  activeMintUrl,
  onSelectMint,
  getMintBalance,
  getCleanMintLabel,
  mintUrl,
  setMintUrl,
  onAddMint,
  onRemoveMint,
  mintToRemove,
  showRemoveMintModal,
  setShowRemoveMintModal,
  onConfirmRemoveMint,
}: MintSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showAddInput, setShowAddInput] = useState(false);
  
  const activeMint = mints.find(m => m.url === activeMintUrl);
  
  const handleAddMint = () => {
    if (mintUrl.trim()) {
      onAddMint();
      setShowAddInput(false);
    }
  };

  return (
    <>
      <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="gap-1.5 text-sm font-normal h-8">
            <Server className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="max-w-[100px] truncate">
              {activeMint ? getCleanMintLabel(activeMint) : 'Select Mint'}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        
        <DropdownMenuContent align="end" className="w-72">
          {/* Mint List */}
          {mints.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              No mints configured
            </div>
          ) : (
            mints.map((mint) => (
              <DropdownMenuItem
                key={mint.url}
                onClick={() => onSelectMint(mint.url)}
                className="flex items-center justify-between py-3 cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {activeMintUrl === mint.url && (
                    <Check className="h-4 w-4 text-primary flex-shrink-0" />
                  )}
                  {activeMintUrl !== mint.url && (
                    <div className="h-4 w-4 flex-shrink-0" />
                  )}
                  <span className="truncate">{getCleanMintLabel(mint)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {getMintBalance(mint.url).toLocaleString()} sats
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveMint(mint);
                    }}
                    className="p-1 hover:bg-destructive/10 rounded transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                  </button>
                </div>
              </DropdownMenuItem>
            ))
          )}
          
          <DropdownMenuSeparator />
          
          {/* Add Mint */}
          {showAddInput ? (
            <div className="p-2 space-y-2">
              <Input
                placeholder="https://mint.example.com"
                value={mintUrl}
                onChange={(e) => setMintUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddMint();
                  if (e.key === 'Escape') {
                    setShowAddInput(false);
                    setMintUrl('');
                  }
                }}
                className="h-8 text-sm"
                autoFocus
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={handleAddMint}
                  disabled={!mintUrl.trim()}
                  className="flex-1 h-7"
                >
                  Add
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setShowAddInput(false);
                    setMintUrl('');
                  }}
                  className="flex-1 h-7"
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <DropdownMenuItem
              onClick={(e) => {
                e.preventDefault();
                setShowAddInput(true);
              }}
              className="py-2 cursor-pointer"
            >
              <Plus className="h-4 w-4 mr-2 text-primary" />
              Add Mint
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      
      {/* Remove Mint Confirmation Dialog */}
      <Dialog open={showRemoveMintModal} onOpenChange={setShowRemoveMintModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Remove Mint</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove this mint? Any balance held with this mint will no longer be accessible from this wallet.
            </DialogDescription>
          </DialogHeader>
          {mintToRemove && (
            <div className="py-4">
              <div className="bg-muted p-3 rounded-lg">
                <div className="font-medium">{getCleanMintLabel(mintToRemove)}</div>
                <div className="text-sm text-muted-foreground truncate">{mintToRemove.url}</div>
                <div className="text-sm text-primary mt-1">
                  Balance: {getMintBalance(mintToRemove.url).toLocaleString()} sats
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setShowRemoveMintModal(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={onConfirmRemoveMint}>
              Remove Mint
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
