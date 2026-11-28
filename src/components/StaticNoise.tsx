import { useEffect, useRef } from 'react';

const WIDTH = 160;
const HEIGHT = 90;
const FRAME_MS = 80;

/** Old-TV static behind empty states. One still frame with reduced motion. */
export default function StaticNoise({ opacity = 0.09 }: { opacity?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = ref.current?.getContext('2d');
    if (!context) return;
    const image = context.createImageData(WIDTH, HEIGHT);
    const draw = () => {
      for (let i = 0; i < image.data.length; i += 4) {
        const grey = Math.random() * 255;
        image.data[i] = image.data[i + 1] = image.data[i + 2] = grey;
        image.data[i + 3] = 255;
      }
      context.putImageData(image, 0, 0);
    };
    draw();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => {
      if (!document.hidden) draw();
    }, FRAME_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <canvas
      ref={ref}
      width={WIDTH}
      height={HEIGHT}
      aria-hidden="true"
      data-testid="static-noise"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        opacity,
        pointerEvents: 'none',
        imageRendering: 'pixelated',
        maskImage: 'radial-gradient(ellipse at center, #000 35%, transparent 75%)',
        WebkitMaskImage: 'radial-gradient(ellipse at center, #000 35%, transparent 75%)',
      }}
    />
  );
}
