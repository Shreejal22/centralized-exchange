import { useAuthStore } from '@/store/useAuthStore';
import { API_BASE } from '@/config/api';

export type OrderSide = 'BUY' | 'SELL';
export type OrderType = 'LIMIT' | 'MARKET';
export type TimeInForce = 'GTC' | 'POST_ONLY' | 'IOC';
export type OrderStatus = 'NEW' | 'PARTIALLY_FILLED' | 'FILLED' | 'CANCELED' | 'CANCELLED' | 'REJECTED';

export interface PlaceOrderRequest {
  symbol: string;
  side: OrderSide;
  orderType: OrderType;
  timeInForce: TimeInForce;
  quantity: string;
  price: string | null;
  clientOrderId: string;
}

// Matches your Java OrderResponse.java exactly
export interface OrderResponse {
  id: number;
  matchingId: string;
  symbol: string;
  side: OrderSide;
  orderType: OrderType;
  timeInForce: TimeInForce;
  price: number | null;
  quantity: number;
  filledQuantity: number;
  status: OrderStatus;
  clientOrderId: string;
  createdAt: string;
  updatedAt: string;
}


export async function placeOrder(payload: PlaceOrderRequest): Promise<OrderResponse> {
  const { userId, token, isAuthenticated } = useAuthStore.getState();
  if (!isAuthenticated || !userId) {
    throw new Error('Please log in or sign up before trading');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Idempotency-Key': payload.clientOrderId,
    'X-User-Id': String(userId),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}/orders`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let errorMessage = `Failed to place order (${response.status})`;
    try {
      const rawText = await response.text();
      try {
        const errorData = JSON.parse(rawText);
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        if (rawText && rawText.trim().length > 0) {
          errorMessage = rawText;
        }
      }
    } catch (e) {
      console.error('Failed to parse order error response:', e);
    }
    throw new Error(errorMessage);
  }

  return response.json();
}