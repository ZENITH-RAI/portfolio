import React, { useEffect, useRef } from 'react';
import type { LiveConnectionState } from '../services/geminiLive';

interface OrbVisualizerProps {
  state: LiveConnectionState;
  userVolume: number; // 0 to 1
  aiVolume: number;   // 0 to 1
}

export const OrbVisualizer: React.FC<OrbVisualizerProps> = ({
  state,
  userVolume,
  aiVolume,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let phase = 0;

    // Smoothed volumes to avoid harsh visual jitter
    let currentAiVol = 0;
    let currentUserVol = 0;

    const render = () => {
      // Resize dynamically for crisp high-DPI screens
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const dpr = window.devicePixelRatio || 1;

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const centerX = width / 2;
      const centerY = height / 2;
      const baseRadius = Math.min(width, height) * 0.22;

      // Smooth interpolation
      currentAiVol += (aiVolume - currentAiVol) * 0.15;
      currentUserVol += (userVolume - currentUserVol) * 0.2;

      phase += 0.04;

      // Select color palettes based on current live state
      let primaryColor = 'rgba(56, 189, 248, '; // cyan-400
      let secondaryColor = 'rgba(168, 85, 247, '; // purple-500
      let tertiaryColor = 'rgba(236, 72, 153, '; // pink-500
      let glowColor = 'rgba(56, 189, 248, 0.25)';

      if (state === 'disconnected') {
        primaryColor = 'rgba(99, 102, 241, '; // indigo-500
        secondaryColor = 'rgba(129, 140, 248, '; // indigo-400
        tertiaryColor = 'rgba(165, 180, 252, '; // indigo-300
        glowColor = 'rgba(99, 102, 241, 0.12)';
      } else if (state === 'connecting') {
        primaryColor = 'rgba(251, 191, 36, '; // amber-400
        secondaryColor = 'rgba(245, 158, 11, ';
        tertiaryColor = 'rgba(217, 119, 6, ';
        glowColor = 'rgba(251, 191, 36, 0.3)';
      } else if (state === 'interrupted') {
        primaryColor = 'rgba(244, 63, 94, '; // rose-500
        secondaryColor = 'rgba(239, 68, 68, ';
        tertiaryColor = 'rgba(225, 29, 72, ';
        glowColor = 'rgba(244, 63, 94, 0.4)';
      } else if (state === 'speaking') {
        primaryColor = 'rgba(192, 132, 252, '; // purple-400
        secondaryColor = 'rgba(244, 114, 182, '; // pink-400
        tertiaryColor = 'rgba(56, 189, 248, '; // cyan-400
        glowColor = `rgba(216, 180, 254, ${0.35 + currentAiVol * 0.5})`;
      } else if (state === 'listening' || state === 'connected') {
        primaryColor = 'rgba(34, 211, 238, '; // cyan-400
        secondaryColor = 'rgba(45, 212, 191, '; // teal-400
        tertiaryColor = 'rgba(96, 165, 250, '; // blue-400
        glowColor = `rgba(34, 211, 238, ${0.25 + currentUserVol * 0.5})`;
      }

      const activeVolume = state === 'speaking' ? currentAiVol : currentUserVol;

      // 1. Outer Ambient Glow
      const glowRadius = baseRadius * (1.6 + activeVolume * 0.8);
      const glowGrad = ctx.createRadialGradient(centerX, centerY, baseRadius * 0.5, centerX, centerY, glowRadius);
      glowGrad.addColorStop(0, glowColor);
      glowGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      // 2. Dynamic Pulsing Wave Rings
      const ringCount = 3;
      for (let r = 0; r < ringCount; r++) {
        const ringOffset = (r * Math.PI) / 3;
        const ringVolumeFactor = activeVolume * (r + 1) * 22;
        const radius = baseRadius * (1 + (r + 1) * 0.18) + Math.sin(phase + ringOffset) * 6 + ringVolumeFactor;

        ctx.beginPath();
        const segments = 60;
        for (let i = 0; i <= segments; i++) {
          const theta = (i / segments) * Math.PI * 2;
          const wobble = Math.sin(theta * 5 + phase * 2 + ringOffset) * (4 + activeVolume * 14);
          const currentR = radius + wobble;
          const x = centerX + Math.cos(theta) * currentR;
          const y = centerY + Math.sin(theta) * currentR;

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.closePath();
        ctx.strokeStyle = `${primaryColor}${0.2 + (ringCount - r) * 0.15 + activeVolume * 0.3})`;
        ctx.lineWidth = 1.5 + activeVolume * 2;
        ctx.stroke();
      }

      // 3. Central Morphing Core Orb
      const points = 48;
      const coreRadius = baseRadius * (1 + activeVolume * 0.4);

      ctx.beginPath();
      for (let i = 0; i <= points; i++) {
        const angle = (i / points) * Math.PI * 2;
        // Harmonic frequencies for natural organic pulsation
        const harm1 = Math.sin(angle * 3 + phase * 2) * (8 + activeVolume * 24);
        const harm2 = Math.cos(angle * 5 - phase * 1.5) * (5 + activeVolume * 16);
        const r = coreRadius + harm1 + harm2;
        const px = centerX + Math.cos(angle) * r;
        const py = centerY + Math.sin(angle) * r;

        if (i === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.closePath();

      // Core Gradient with 3D spherical shading
      const coreGrad = ctx.createRadialGradient(
        centerX - coreRadius * 0.3,
        centerY - coreRadius * 0.3,
        coreRadius * 0.1,
        centerX,
        centerY,
        coreRadius * 1.2
      );
      coreGrad.addColorStop(0, '#ffffff');
      coreGrad.addColorStop(0.2, `${primaryColor}0.95)`);
      coreGrad.addColorStop(0.65, `${secondaryColor}0.85)`);
      coreGrad.addColorStop(1, `${tertiaryColor}0.4)`);

      ctx.fillStyle = coreGrad;
      ctx.fill();

      // Core rim lighting
      ctx.strokeStyle = '#ffffff88';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.restore();

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [state, userVolume, aiVolume]);

  return (
    <div className="relative w-full max-w-md aspect-square mx-auto flex items-center justify-center">
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
      />
    </div>
  );
};

