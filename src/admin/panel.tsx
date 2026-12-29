import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { boot } from './boot';
import { useData } from './api';

export interface PanelState { user: { name: string; username: string; email: string }; commentsWaiting: number; reportsOpen: number; imagekit: boolean; ai: boolean; mailbox: boolean }
const none: PanelState = { user: { name: boot.user?.name ?? '', username: '', email: boot.user?.email ?? '' }, commentsWaiting: 0, reportsOpen: 0, imagekit: false, ai: true, mailbox: true };
const Ctx = createContext(none);
export const usePanel = () => useContext(Ctx);
/** Who is signed in, what is connected, and the numbers next to the menu. Read again after every change and once a minute. */
export function PanelProvider({ children }: { children: ReactNode }) {
  const { data, reload } = useData<PanelState>('get_panel');
  useEffect(() => { const again = () => void reload(), t = setInterval(() => { if (!document.hidden) again(); }, 60_000); addEventListener('md-changed', again); return () => { removeEventListener('md-changed', again); clearInterval(t); }; }, [reload]);
  const v = useMemo(() => data ?? none, [data]);
  return <Ctx value={v}>{children}</Ctx>;
}
