import React, { useEffect, useRef } from 'react';
import { createHeroScene } from './heroScene.js';

// Smaller version of the hero farm for the login screen (desktop only; hidden on phones by CSS).
export default function LoginScene() {
  const ref = useRef(null);
  useEffect(() => {
    if (matchMedia('(max-width: 900px)').matches) return undefined;
    const s = createHeroScene(ref.current, { compact: true });
    s.setScroll(0.08);
    return () => s.dispose();
  }, []);
  return <canvas ref={ref} aria-hidden="true" />;
}
