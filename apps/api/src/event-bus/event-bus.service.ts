import { Injectable } from '@nestjs/common';

export interface BusEvent {
  type: string;
  organizationId: string;
  payload: Record<string, unknown>;
}

@Injectable()
export class EventBusService {
  private listeners = new Map<string, Set<(event: BusEvent) => void | Promise<void>>>();

  on(type: string, handler: (event: BusEvent) => void | Promise<void>) {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type)!.add(handler);
  }

  off(type: string, handler: (event: BusEvent) => void | Promise<void>) {
    this.listeners.get(type)?.delete(handler);
  }

  async emit(event: BusEvent) {
    const handlers = this.listeners.get(event.type);
    if (handlers) {
      for (const handler of handlers) {
        try {
          await handler(event);
        } catch (err) {
          console.error(`EventBus error for ${event.type}:`, err);
        }
      }
    }
    const wildcardHandlers = this.listeners.get('*');
    if (wildcardHandlers) {
      for (const handler of wildcardHandlers) {
        try {
          await handler(event);
        } catch (err) {
          console.error(`EventBus wildcard error:`, err);
        }
      }
    }
  }
}
