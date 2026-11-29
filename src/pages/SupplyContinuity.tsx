import { useState } from 'react';
import { LuLifeBuoy, LuPowerOff } from 'react-icons/lu';
import { useApp } from '../lib/store';
import { PageHeader, Tabs } from '../components/ui';
import Continuity from './Continuity';
import Shutdowns from './Shutdowns';

/** One place for supply continuity: the risk of losing the heat, and the shutdown record behind it. */
export default function SupplyContinuity() {
  const { route, intent } = useApp();
  const [tab, setTab] = useState<'risk' | 'shutdowns'>(route === 'shutdowns' || (intent.shutdownSourceId && !intent.continuity) ? 'shutdowns' : 'risk');
  const [src, setSrc] = useState<string | undefined>(intent.shutdownSourceId);
  return (
    <>
      <PageHeader eyebrow="Supply risk" title="Supply Continuity" subtitle="Will the heat keep coming? Risk of losing supply, the plan to protect the buyer, and the full shutdown record behind it." />
      <div className="mb-5"><Tabs value={tab} onChange={setTab} tabs={[
        { id: 'risk', label: <span className="inline-flex items-center gap-1.5"><LuLifeBuoy /> Continuity risk & plan</span> },
        { id: 'shutdowns', label: <span className="inline-flex items-center gap-1.5"><LuPowerOff /> Shutdowns & alerts</span> },
      ]} /></div>
      {tab === 'risk' ? <Continuity embedded onShowShutdowns={(id) => { setSrc(id); setTab('shutdowns'); }} /> : <Shutdowns key={src ?? 'all'} embedded initialSourceId={src} />}
    </>
  );
}
