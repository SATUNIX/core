
type EventHandler = (data: any) => void;

class EventBus {
  private listeners: Record<string, EventHandler[]> = {};

  // Subscribe to an event ID
  on(eventId: string, handler: EventHandler) {
    if (!this.listeners[eventId]) {
      this.listeners[eventId] = [];
    }
    this.listeners[eventId].push(handler);
    
    // Return unsubscribe function
    return () => {
      this.listeners[eventId] = this.listeners[eventId].filter(h => h !== handler);
    };
  }

  // Emit data to an event ID
  emit(eventId: string, data: any) {
    if (this.listeners[eventId]) {
      this.listeners[eventId].forEach(handler => handler(data));
    }
  }
}

export const eventBus = new EventBus();

// Expose to window for external scripting/debugging
// Usage in console: window.nexus.emit('my-event-id', { value: 100 })
if (typeof window !== 'undefined') {
  (window as any).nexus = eventBus;
}