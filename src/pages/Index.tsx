import { useSeoMeta } from '@unhead/react';
import { Wallet } from '@/components/wallet/Wallet';

const Index = () => {
  useSeoMeta({
    title: 'Satoshi Wallet',
    description: 'A simple Bitcoin Lightning wallet powered by Cashu',
  });

  return <Wallet />;
};

export default Index;
