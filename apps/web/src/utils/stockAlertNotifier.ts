/**
 * Stock Alert Notifier Utility
 * Provides synthesized audio chime (Web Audio API) and Desktop Web Notifications
 * for low-stock / out-of-stock events in the Admin operations dashboard.
 */

class StockAlertNotifier {
  private audioCtx: AudioContext | null = null;
  private notifiedItems = new Set<string>();

  /**
   * Request desktop notification permission if not yet decided.
   */
  public async requestPermission(): Promise<NotificationPermission> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'denied';
    }
    if (Notification.permission === 'default') {
      try {
        return await Notification.requestPermission();
      } catch {
        return 'default';
      }
    }
    return Notification.permission;
  }

  /**
   * Play a clean, premium, synthesized notification chime using Web Audio API.
   * Does not depend on external MP3/WAV network files.
   */
  public playChime(): void {
    if (typeof window === 'undefined') return;
    try {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;

      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        this.audioCtx = new AudioContextClass();
      }

      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }

      const now = this.audioCtx.currentTime;

      // Note 1: Golden bell tone (587.33 Hz - D5)
      const osc1 = this.audioCtx.createOscillator();
      const gain1 = this.audioCtx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, now);
      gain1.gain.setValueAtTime(0.15, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc1.connect(gain1);
      gain1.connect(this.audioCtx.destination);
      osc1.start(now);
      osc1.stop(now + 0.35);

      // Note 2: Harmonic resolution (880.00 Hz - A5)
      const osc2 = this.audioCtx.createOscillator();
      const gain2 = this.audioCtx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880.0, now + 0.12);
      gain2.gain.setValueAtTime(0.2, now + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc2.connect(gain2);
      gain2.connect(this.audioCtx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.55);
    } catch {
      // Audio autoplay policy or hardware restriction fallback
    }
  }

  /**
   * Send a system / desktop notification and ring the audio chime.
   */
  public notifyLowStock(item: {
    id: string;
    name: string;
    packageSize?: string;
    stock: number;
    threshold: number;
  }): void {
    const key = `${item.id}-${item.stock}`;
    if (this.notifiedItems.has(key)) return;
    this.notifiedItems.add(key);

    this.playChime();

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        const title = item.stock === 0 ? `🚨 Out of Stock: ${item.name}` : `⚠️ Low Stock Alert: ${item.name}`;
        const body =
          item.stock === 0
            ? `${item.name} (${item.packageSize || 'standard'}) is completely sold out.`
            : `Only ${item.stock} units remaining (below threshold of ${item.threshold}). Restock needed.`;

        const notification = new Notification(title, {
          body,
          icon: '/favicon.ico',
          badge: '/favicon.ico',
          tag: `stock-${item.id}`,
        });

        notification.onclick = () => {
          window.focus();
          notification.close();
        };
      } catch {
        // Notification API fallback
      }
    }
  }
}

export const stockAlertNotifier = new StockAlertNotifier();
