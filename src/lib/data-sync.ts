/**
 * Global event emitter for syncing data across pages
 * When analysis completes, this event is fired to trigger refreshes in other tabs
 */

type DataSyncEvent = 'analysis-completed' | 'history-updated' | 'stats-updated';

interface DataSyncListener {
  (event: DataSyncEvent): void;
}

class DataSyncEmitter {
  private listeners: Set<DataSyncListener> = new Set();
  private refreshCallbacks: Set<() => void> = new Set();

  on(listener: DataSyncListener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  // Register a refresh callback (for data refetching)
  onRefreshNeeded(callback: () => void) {
    this.refreshCallbacks.add(callback);
    return () => {
      this.refreshCallbacks.delete(callback);
    };
  }

  emit(event: DataSyncEvent) {
    console.log(`📡 Data sync event: ${event}`);
    
    // Call all event listeners
    this.listeners.forEach(listener => {
      try {
        listener(event);
      } catch (error) {
        console.error('Error in data sync listener:', error);
      }
    });

    // If analysis completed, trigger refresh callbacks
    if (event === 'analysis-completed') {
      console.log(`🔄 Triggering ${this.refreshCallbacks.size} data refresh callbacks`);
      this.refreshCallbacks.forEach(callback => {
        try {
          callback();
        } catch (error) {
          console.error('Error in refresh callback:', error);
        }
      });
    }
  }

  clear() {
    this.listeners.clear();
    this.refreshCallbacks.clear();
  }
}

export const dataSyncEmitter = new DataSyncEmitter();
