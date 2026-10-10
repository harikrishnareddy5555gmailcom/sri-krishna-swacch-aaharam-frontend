/**
 * Admin Order Audio & Voice Notifier
 *
 * Provides:
 * 1. 2-Second Rich Harmonic Chime (Web Audio API synthetic chime)
 * 2. Natural Text-to-Speech Voice Announcement ("You received an order for...")
 * 3. Background Web Notification (when browser tab is inactive)
 */

// Global AudioContext singleton to avoid browser garbage collection & initialization latency
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    if (!audioCtx) {
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxClass) {
        audioCtx = new AudioCtxClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

/**
 * Pre-unlocks audio context upon user click or tap so mobile Chrome allows background/foreground sounds.
 */
export function unlockAudioContext(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume();
  }
}

/**
 * Plays a luxurious 2-second dual-harmonic chime sequence.
 */
export function playTwoSecondChime(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Helper to play a harmonic note pair with smooth envelope
    const playHarmonic = (freq1: number, freq2: number, startTime: number, duration: number, gainLevel: number) => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';

      osc1.frequency.setValueAtTime(freq1, startTime);
      osc2.frequency.setValueAtTime(freq2, startTime);

      // Smooth attack & exponential decay
      gainNode.gain.setValueAtTime(0.001, startTime);
      gainNode.gain.linearRampToValueAtTime(gainLevel, startTime + 0.03);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + duration);
      osc2.stop(startTime + duration);
    };

    // ── 2-Second Chime Melodic Progression ──
    // Note 1 (0.0s): C5 (523 Hz) + G5 (784 Hz)
    playHarmonic(523.25, 783.99, now, 0.45, 0.18);

    // Note 2 (0.28s): E5 (659 Hz) + C6 (1046 Hz)
    playHarmonic(659.25, 1046.50, now + 0.28, 0.55, 0.22);

    // Note 3 (0.85s): G5 (784 Hz) + E6 (1318 Hz)
    playHarmonic(783.99, 1318.51, now + 0.85, 0.45, 0.20);

    // Note 4 (1.18s): C6 (1046 Hz) + G6 (1568 Hz) — Grand resolution
    playHarmonic(1046.50, 1567.98, now + 1.18, 0.82, 0.25);
  } catch (err) {
    console.warn('[AudioNotifier] Chime playback warning:', err);
  }
}

/**
 * Announces the order details via browser speech synthesis.
 */
export function speakOrderAnnouncement(text: string): void {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel(); // Cancel any lingering utterance
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.05;
    utterance.volume = 1.0;
    utterance.lang = 'en-IN';

    window.speechSynthesis.speak(utterance);
  } catch (err) {
    console.warn('[AudioNotifier] Speech synthesis warning:', err);
  }
}

/**
 * Trigger background native browser notification.
 */
export function sendBrowserNotification(title: string, body: string, actionUrl?: string): void {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return;

    if (Notification.permission === 'granted') {
      const notif = new Notification(title, {
        body,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: 'sksa-order-alert',
      });
      if (actionUrl) {
        notif.onclick = () => {
          window.focus();
          window.location.href = actionUrl;
        };
      }
    } else if (Notification.permission !== 'denied') {
      void Notification.requestPermission();
    }
  } catch {
    // Ignore notification permission errors
  }
}

export interface AudioNotifierSettings {
  soundEnabled: boolean;
  voiceEnabled: boolean;
}

export function getAudioNotifierSettings(): AudioNotifierSettings {
  try {
    const sound = localStorage.getItem('sksa_admin_order_sound') !== 'false'; // default true
    const voice = localStorage.getItem('sksa_admin_order_voice') !== 'false'; // default true
    return { soundEnabled: sound, voiceEnabled: voice };
  } catch {
    return { soundEnabled: true, voiceEnabled: true };
  }
}

export function saveAudioNotifierSettings(settings: Partial<AudioNotifierSettings>): void {
  try {
    if (settings.soundEnabled !== undefined) {
      localStorage.setItem('sksa_admin_order_sound', String(settings.soundEnabled));
    }
    if (settings.voiceEnabled !== undefined) {
      localStorage.setItem('sksa_admin_order_voice', String(settings.voiceEnabled));
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Main coordinator: Called when new order(s) are detected.
 */
export function triggerNewOrderAlert(newOrders: Array<{
  orderNumber: string;
  items?: Array<{ productName: string; variantName?: string | null | undefined; quantity: number }> | undefined;
}>): void {
  if (!newOrders || newOrders.length === 0) return;

  const settings = getAudioNotifierSettings();

  // 1. Play 2-Second Chime
  if (settings.soundEnabled) {
    playTwoSecondChime();
  }

  // 2. Prepare announcement text
  let announcementText = '';
  const first = newOrders[0];
  if (newOrders.length === 1 && first) {
    const itemsList = first.items && first.items.length > 0
      ? first.items.map((it) => `${it.quantity} ${it.productName}${it.variantName ? ` ${it.variantName}` : ''}`).join(', ')
      : 'items';
    announcementText = `You received a new order for ${itemsList}!`;
  } else {
    announcementText = `Attention! You received ${newOrders.length} new orders! Please open to pack.`;
  }

  // 3. Speak announcement after slight delay to let chime begin
  if (settings.voiceEnabled && announcementText) {
    setTimeout(() => {
      speakOrderAnnouncement(announcementText);
    }, 450);
  }

  // 4. Background browser notification if page is hidden
  if (typeof document !== 'undefined' && document.hidden) {
    sendBrowserNotification(
      `🔔 ${newOrders.length} New Order${newOrders.length > 1 ? 's' : ''} Received!`,
      announcementText,
      '/admin/orders'
    );
  }
}
