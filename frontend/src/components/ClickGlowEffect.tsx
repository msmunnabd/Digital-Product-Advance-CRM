import React, { useEffect, useState } from 'react';

interface ClickRipple {
  id: number;
  x: number;
  y: number;
  color: string;
}

interface SparkParticle {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  size: number;
  color: string;
}

export const ClickGlowEffect: React.FC = () => {
  const [ripples, setRipples] = useState<ClickRipple[]>([]);
  const [sparks, setSparks] = useState<SparkParticle[]>([]);

  useEffect(() => {
    let nextId = 1;

    const handlePointerDown = (e: MouseEvent | PointerEvent) => {
      // Primary left click only
      if (e.button !== 0) return;

      const x = e.clientX;
      const y = e.clientY;
      const id = nextId++;

      // Executive subtle luxury tones: Electric Ice Blue, Royal Indigo, Soft Platinum, Warm Gold
      const colors = [
        '#3b82f6', // Electric Ice Blue
        '#6366f1', // Royal Indigo
        '#0ea5e9', // Sky Cyan
        '#8b5cf6', // Violet
      ];
      const selectedColor = colors[Math.floor(Math.random() * colors.length)];

      // 1. Subtle Precision Radial Glow Ripple
      setRipples(prev => [...prev.slice(-10), { id, x, y, color: selectedColor }]);

      // 2. 4 Subtle micro-sparks shooting gently
      const newSparks: SparkParticle[] = [];
      const sparkCount = 4;
      for (let i = 0; i < sparkCount; i++) {
        const angle = (Math.PI * 2 * i) / sparkCount + (Math.random() * 0.4 - 0.2);
        const distance = 16 + Math.random() * 20;
        const sparkId = nextId++;
        newSparks.push({
          id: sparkId,
          x,
          y,
          dx: Math.cos(angle) * distance,
          dy: Math.sin(angle) * distance,
          size: 2 + Math.random() * 2,
          color: selectedColor,
        });
      }

      setSparks(prev => [...prev.slice(-20), ...newSparks]);

      // Remove after animation completes
      setTimeout(() => {
        setRipples(prev => prev.filter(r => r.id !== id));
      }, 580);

      setTimeout(() => {
        const sparkIds = new Set(newSparks.map(s => s.id));
        setSparks(prev => prev.filter(s => !sparkIds.has(s.id)));
      }, 500);
    };

    window.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-[999999] overflow-hidden select-none">
      {/* Precision Ambient Ripples */}
      {ripples.map(ripple => (
        <div
          key={ripple.id}
          className="click-light-ripple"
          style={{
            left: `${ripple.x}px`,
            top: `${ripple.y}px`,
            background: `radial-gradient(circle, rgba(255, 255, 255, 0.95) 0%, ${ripple.color} 30%, transparent 70%)`,
            boxShadow: `0 0 18px 2px ${ripple.color}`,
          }}
        />
      ))}

      {/* Subtle Micro-Glow Sparks */}
      {sparks.map(spark => (
        <div
          key={spark.id}
          className="fixed rounded-full pointer-events-none"
          style={{
            left: `${spark.x}px`,
            top: `${spark.y}px`,
            width: `${spark.size}px`,
            height: `${spark.size}px`,
            backgroundColor: spark.color,
            boxShadow: `0 0 6px 1px ${spark.color}`,
            animation: 'micro-spark 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards',
            '--dx': `${spark.dx}px`,
            '--dy': `${spark.dy}px`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
};
