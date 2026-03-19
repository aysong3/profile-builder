import { useState, useEffect, useCallback, useRef } from 'react';
import type { AuthState } from '../../shared/types';

/**
 * useAuth hook — manages authentication state and auto-lock heartbeat.
 *
 * Responsibilities:
 * 1. On mount, check if a master password exists (IPC call to main process)
 * 2. Track auth state: loading → firstLaunch | locked → unlocked
 * 3. When unlocked, send periodic heartbeats on user activity (mouse/keyboard)
 *    so the main process can track idle time for auto-lock
 * 4. Listen for auto-lock events from the main process (when idle timeout expires)
 * 5. Provide methods to transition state (onPasswordCreated, onUnlocked, onLock)
 */

interface UseAuthReturn {
  authState: AuthState;
  onPasswordCreated: () => void;
  onUnlocked: () => void;
  onLock: () => void;
}

/** How often to send heartbeats when user is active (30 seconds) */
const HEARTBEAT_INTERVAL_MS = 30000;

export function useAuth(): UseAuthReturn {
  const [authState, setAuthState] = useState<AuthState>('loading');
  const heartbeatIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  /**
   * Check initial auth status on mount.
   */
  useEffect(() => {
    async function checkStatus() {
      try {
        const status = await window.electronAPI.authCheckStatus();
        setAuthState(status);
      } catch {
        // If IPC fails (shouldn't happen), default to locked
        setAuthState('locked');
      }
    }
    checkStatus();
  }, []);

  /**
   * Listen for auto-lock events from the main process.
   * When the auto-lock timer expires, the main process sends an event
   * and we transition to 'locked' state.
   */
  useEffect(() => {
    const handleLocked = () => {
      setAuthState('locked');
      stopHeartbeat();
    };

    window.electronAPI.onAuthLocked(handleLocked);

    return () => {
      window.electronAPI.removeAuthLockedListener();
    };
  }, []);

  /**
   * Start sending heartbeats to the main process when the user is active.
   * Activity is detected by mouse movement, key presses, and clicks.
   */
  const startHeartbeat = useCallback(() => {
    // Track user activity
    const handleActivity = () => {
      lastActivityRef.current = Date.now();
    };

    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('mousedown', handleActivity);
    window.addEventListener('scroll', handleActivity, true);

    // Send heartbeat periodically if user was recently active
    heartbeatIntervalRef.current = setInterval(() => {
      const timeSinceActivity = Date.now() - lastActivityRef.current;
      // Only send heartbeat if user was active in the last interval
      if (timeSinceActivity < HEARTBEAT_INTERVAL_MS + 5000) {
        window.electronAPI.authHeartbeat();
      }
    }, HEARTBEAT_INTERVAL_MS);

    // Send an initial heartbeat immediately
    window.electronAPI.authHeartbeat();

    // Store cleanup function
    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('mousedown', handleActivity);
      window.removeEventListener('scroll', handleActivity, true);
    };
  }, []);

  const stopHeartbeat = useCallback(() => {
    if (heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current);
      heartbeatIntervalRef.current = null;
    }
  }, []);

  /**
   * Start heartbeat when auth state changes to 'unlocked'.
   */
  useEffect(() => {
    if (authState === 'unlocked') {
      const cleanup = startHeartbeat();
      return () => {
        cleanup();
        stopHeartbeat();
      };
    }
    return undefined;
  }, [authState, startHeartbeat, stopHeartbeat]);

  // ─── State Transition Handlers ─────────────────────────────────────────

  /** Called after the master password is created for the first time. */
  const onPasswordCreated = useCallback(() => {
    setAuthState('unlocked');
  }, []);

  /** Called after successful password verification on the unlock screen. */
  const onUnlocked = useCallback(() => {
    setAuthState('unlocked');
  }, []);

  /** Called when the user manually locks the app or auto-lock triggers. */
  const onLock = useCallback(() => {
    window.electronAPI.authLock();
    setAuthState('locked');
    stopHeartbeat();
  }, [stopHeartbeat]);

  return {
    authState,
    onPasswordCreated,
    onUnlocked,
    onLock,
  };
}
