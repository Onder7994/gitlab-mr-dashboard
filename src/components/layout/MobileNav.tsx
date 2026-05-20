// Wrapper - state isOpen on client
// layout - server component, because state here
'use client';

import { useState, useCallback } from 'react';
import { Topbar } from './Topbar';

interface Props {
  user: { name?: string | null; email?: string | null };
}

export function MobileNav({ user }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  return <Topbar user={user} isOpen={isOpen} onOpen={open} onClose={close} />;
}
