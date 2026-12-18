import { createElement, useEffect, useRef, useState } from 'react';
import '@google/model-viewer';

export default function ProductModel({ src, name }: { src: string; name: string }) {
  const viewer = useRef<HTMLElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = viewer.current;
    const handleError = () => setFailed(true);
    element?.addEventListener('error', handleError);
    return () => element?.removeEventListener('error', handleError);
  }, []);

  if (failed) return <p role="status">La vista 3D no está disponible. Puedes consultar la foto del plato.</p>;

  return (
    <div className="mt-3 rounded-[14px] bg-shelf">
      {createElement('model-viewer', {
        ref: viewer,
        src,
        alt: `Ilustración 3D de ${name}`,
        'camera-controls': true,
        'touch-action': 'pan-y',
        'shadow-intensity': '0.6',
        style: { width: '100%', height: '16rem' },
      })}
      <p className="px-4 pb-3 text-sm text-ink-2">Ilustración referencial. Arrastra para girar.</p>
    </div>
  );
}
