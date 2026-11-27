/**
 * Centralized API and WebSocket configuration
 * Supports both development (localhost:8080) and production/docker (Nginx reverse proxy or env override)
 */

export const API_BASE = import.meta.env.VITE_API_BASE || (
  typeof window !== 'undefined' && window.location.port === '5173'
    ? 'http://localhost:8080/api'
    : '/api'
);

export const WS_BASE = import.meta.env.VITE_WS_BASE || (
  typeof window !== 'undefined' && window.location.port === '5173'
    ? 'ws://localhost:8080/ws'
    : (typeof window !== 'undefined'
        ? `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`
        : 'ws://localhost:8080/ws')
);
