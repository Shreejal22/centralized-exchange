import { Client, type StompSubscription } from '@stomp/stompjs';
import { useAccountStore } from '@/store/useAccountStore';
import { WS_BASE } from '@/config/api';

class WebSocketService {
  private client: Client;
  private pendingSubscriptions: Array<{ topic: string; callback: (msg: any) => void }>;

  constructor() {
    this.pendingSubscriptions = [];
    this.client = new Client({
      brokerURL: WS_BASE,
      reconnectDelay: 5000,
      onConnect: () => {
        console.log('✅ Connected to STOMP Broker');

        // Global subscription to balances updating Zustand store instantly
        this.client.subscribe('/topic/user.balances', (message) => {
          try {
            const data = JSON.parse(message.body);
            const store = useAccountStore.getState();

            if (Array.isArray(data)) {
              store.setBalances(
                data.map((b: any) => ({
                  asset: String(b.asset),
                  available: Number(b.available),
                  locked: Number(b.locked ?? b.reserved ?? 0),
                  total: Number(
                    b.total ?? ((Number(b.available) || 0) + (Number(b.locked ?? b.reserved) || 0))
                  ),
                }))
              );
            } else if (data && typeof data === 'object') {
              if (Array.isArray(data.balances)) {
                store.setBalances(
                  data.balances.map((b: any) => ({
                    asset: String(b.asset),
                    available: Number(b.available),
                    locked: Number(b.locked ?? b.reserved ?? 0),
                    total: Number(
                      b.total ?? ((Number(b.available) || 0) + (Number(b.locked ?? b.reserved) || 0))
                    ),
                  }))
                );
              } else if ('asset' in data) {
                store.updateBalance({
                  asset: String(data.asset),
                  available: Number(data.available),
                  locked: Number(data.locked ?? data.reserved ?? 0),
                  total: Number(
                    data.total ?? ((Number(data.available) || 0) + (Number(data.locked ?? data.reserved) || 0))
                  ),
                });
              }
            }
          } catch {
            console.error('Failed to parse balance message', message.body);
          }
        });

        this.pendingSubscriptions.forEach((sub) => {
          this.client.subscribe(sub.topic, (message) => {
            try {
              sub.callback(JSON.parse(message.body));
            } catch {
              console.error('Failed to parse message', message.body);
            }
          });
        });
        this.pendingSubscriptions = [];
      },
      onStompError: (frame) => {
        console.error('❌ STOMP error', frame);
      },
    });
  }

  connect() {
    if (!this.client.active) {
      this.client.activate();
    }
  }

  disconnect() {
    if (this.client.active) {
      this.client.deactivate();
      this.pendingSubscriptions = [];
    }
  }

  subscribe(topic: string, callback: (message: any) => void): StompSubscription | null {
    // Prevent double subscribing to balances if it's handled globally above
    if (topic === '/topic/user.balances') return null;

    if (this.client.connected) {
      return this.client.subscribe(topic, (message) => {
        try {
          callback(JSON.parse(message.body));
        } catch {
          console.error('Failed to parse message', message.body);
        }
      });
    }

    console.warn(`Queueing subscription for ${topic} (waiting for connection...)`);
    const pendingItem = { topic, callback };
    this.pendingSubscriptions.push(pendingItem);

    return {
      id: topic,
      unsubscribe: () => {
        const idx = this.pendingSubscriptions.indexOf(pendingItem);
        if (idx !== -1) {
          this.pendingSubscriptions.splice(idx, 1);
        }
      },
    } as StompSubscription;
  }
}

export const wsService = new WebSocketService();