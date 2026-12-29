import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Loader2, ArrowDown } from 'lucide-react';

export default function PullToRefresh({ onRefresh, children }) {
  const [state, setState] = useState({ distance: 0, refreshing: false });
  const startY = useRef(0);
  const pulling = useRef(false);
  const distance = useRef(0);
  const refreshing = useRef(false);

  const onStart = useCallback((e) => {
    if (window.scrollY <= 0 && !refreshing.current) {
      startY.current = e.touches[0].clientY;
      pulling.current = true;
    }
  }, []);

  const onMove = useCallback((e) => {
    if (!pulling.current || refreshing.current) return;
    const delta = e.touches[0].clientY - startY.current;
    if (delta > 0 && window.scrollY <= 0) {
      distance.current = Math.min(delta * 0.5, 80);
      setState({ distance: distance.current, refreshing: false });
    }
  }, []);

  const onEnd = useCallback(async () => {
    if (!pulling.current) return;
    pulling.current = false;
    if (distance.current > 60) {
      refreshing.current = true;
      setState({ distance: 0, refreshing: true });
      try { await onRefresh?.(); } catch {}
      refreshing.current = false;
      setState({ distance: 0, refreshing: false });
    } else {
      distance.current = 0;
      setState({ distance: 0, refreshing: false });
    }
  }, [onRefresh]);

  useEffect(() => {
    document.addEventListener('touchstart', onStart, { passive: true });
    document.addEventListener('touchmove', onMove, { passive: true });
    document.addEventListener('touchend', onEnd);
    return () => {
      document.removeEventListener('touchstart', onStart);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onEnd);
    };
  }, [onStart, onMove, onEnd]);

  return (
    <div style={{ transform: `translateY(${state.distance}px)`, transition: pulling.current ? 'none' : 'transform 0.2s ease' }}>
      {(state.distance > 0 || state.refreshing) && (
        <div className="flex justify-center py-2">
          {state.refreshing ? (
            <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
          ) : (
            <ArrowDown
              className="w-5 h-5 text-slate-400 transition-transform"
              style={{ transform: state.distance > 60 ? 'rotate(180deg)' : 'none' }}
            />
          )}
        </div>
      )}
      {children}
    </div>
  );
}