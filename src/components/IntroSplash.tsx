import { useEffect } from 'react';
/** Demo: sin video de introduccion; se salta de inmediato. */
export default function IntroSplash({ onDone }: { onDone: () => void }) {
  useEffect(() => { onDone(); }, []);
  return null;
}
