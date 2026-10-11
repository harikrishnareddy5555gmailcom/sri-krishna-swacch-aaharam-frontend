/**
 * Admin Order Audio & Voice Notifier
 *
 * Provides:
 * 1. 2-Second Rich Harmonic Chime (Web Audio API synthetic chime)
 * 2. Natural Voice Announcement with Crystal-Clear Indian D2C pronunciation:
 *    "Hi Pavan! You received an order for 2 liters of Sesame oil, and 2 liters of Groundnut oil. Start packaging!"
 * 3. Single-flight Guarantee: Strictly deduplicates orders and announcements (zero duplicate speech).
 * 4. High-Clarity Voice Selection: Automatically picks the highest-clarity native neural voice with en-US/en-IN fallback.
 * 5. Instant Stop & Dismiss: Instant cancel of speech (`stopOrderSpeech()`) when Admin closes toast or clicks Mute.
 * 6. Sequential Multi-order Queue: Multiple simultaneous orders announced one-by-one with clean pauses.
 * 7. Cross-Window Instant Broadcast: 0ms real-time event sync across tabs without double-triggering.
 */

// Global AudioContext singleton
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
 * Pre-unlocks audio context upon user click or tap so mobile browsers allow background & foreground sounds.
 */
export function unlockAudioContext(): void {
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }
  } catch {
    // Ignore audio unlock errors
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
    playHarmonic(523.25, 783.99, now, 0.45, 0.18);
    playHarmonic(659.25, 1046.50, now + 0.28, 0.55, 0.22);
    playHarmonic(783.99, 1318.51, now + 0.85, 0.45, 0.20);
    playHarmonic(1046.50, 1567.98, now + 1.18, 0.82, 0.25);
  } catch (err) {
    console.warn('[AudioNotifier] Chime playback warning:', err);
  }
}

// ── Speech Queue Manager (Speaks multiple orders sequentially one-by-one) ────
let speechQueue: string[] = [];
let isSpeaking = false;

// Global deduplication cache to prevent any order from being announced twice within 30 seconds
const recentlyAnnouncedOrderKeys = new Set<string>();

/**
 * Instantly stops and clears all currently speaking announcements and queued orders.
 */
export function stopOrderSpeech(): void {
  try {
    speechQueue = [];
    isSpeaking = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }
}

/**
 * Picks the highest-clarity, best-pronouncing voice available on the device.
 * Prioritizes natural/neural English voices so words sound crisp and human.
 */
function getBestVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  // 1. Natural / Neural Indian English voice (e.g. Microsoft Neerja Online / Google हिन्दी / Ravi)
  const indianNatural = voices.find(
    (v) =>
      v.lang.replace('_', '-').toLowerCase() === 'en-in' &&
      (v.name.includes('Natural') || v.name.includes('Online') || v.name.includes('Neural'))
  );
  if (indianNatural) return indianNatural;

  // 2. Standard Indian English voice
  const indianVoice = voices.find((v) => v.lang.replace('_', '-').toLowerCase() === 'en-in');
  if (indianVoice) return indianVoice;

  // 3. High quality natural English voices (e.g. Microsoft Jenny / Google US English / Samantha)
  const premiumEnglish = voices.find(
    (v) =>
      v.lang.toLowerCase().startsWith('en') &&
      (v.name.includes('Natural') || v.name.includes('Online') || v.name.includes('Premium') || v.name.includes('Enhanced'))
  );
  if (premiumEnglish) return premiumEnglish;

  // 4. Default English voice
  const defaultEnglish = voices.find((v) => v.lang.toLowerCase().startsWith('en') && v.default);
  if (defaultEnglish) return defaultEnglish;

  // 5. Any English voice
  return voices.find((v) => v.lang.toLowerCase().startsWith('en')) || voices[0] || null;
}

function processNextSpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  if (isSpeaking || speechQueue.length === 0) return;

  const nextText = speechQueue.shift();
  if (!nextText) return;

  isSpeaking = true;

  try {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }

    const utterance = new SpeechSynthesisUtterance(nextText);
    
    // Medium, clear, natural pace (0.90 is optimal for high intelligibility without sounding robotic or hurried)
    utterance.rate = 0.90;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    const selectedVoice = getBestVoice();
    if (selectedVoice) {
      utterance.voice = selectedVoice;
      utterance.lang = selectedVoice.lang;
    } else {
      utterance.lang = 'en-IN';
    }

    utterance.onend = () => {
      isSpeaking = false;
      // Gentle pause before starting the next order announcement
      setTimeout(() => {
        processNextSpeech();
      }, 500);
    };

    utterance.onerror = () => {
      isSpeaking = false;
      processNextSpeech();
    };

    window.speechSynthesis.speak(utterance);
  } catch (err) {
    console.warn('[AudioNotifier] Speech execution warning:', err);
    isSpeaking = false;
    processNextSpeech();
  }
}

/**
 * Enqueues an announcement into the speech queue to avoid overlapping speech.
 */
export function speakOrderAnnouncement(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  speechQueue.push(text);
  processNextSpeech();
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

export interface OrderItemPreview {
  productName: string;
  variantName?: string | null | undefined;
  quantity: number;
}

export interface NewOrderAlertItem {
  id?: string;
  orderNumber: string;
  customerName?: string | null | undefined;
  totalAmount?: number | undefined;
  items?: OrderItemPreview[] | undefined;
}

/**
 * Cleans up and normalizes product names so speech synthesis pronounces them perfectly:
 * e.g. "Wood Pressed Sesame Oil" -> "Sesame oil"
 * "Cold Pressed Groundnut Oil" -> "Groundnut oil"
 */
function cleanProductNameForSpeech(name: string): string {
  let cleaned = name.trim();
  // Strip redundant marketing prefixes for clean speech flow
  cleaned = cleaned.replace(/^(wood\s*pressed|cold\s*pressed|organic|pure|natural|artisanal)\s+/i, '');
  cleaned = cleaned.replace(/\s+/g, ' ');
  return cleaned;
}

/**
 * Natural voice formatter matching the exact real customer request:
 * "2 liters of Sesame oil, and 2 liters of Groundnut oil"
 * Handles "1 liter", "2 liters", "500 ml", "1 kg", "500 grams", etc. seamlessly.
 */
export function formatOrderItemsForVoice(items?: OrderItemPreview[]): string {
  if (!items || items.length === 0) return 'products';

  return items
    .map((it) => {
      const qty = it.quantity || 1;
      const rawVariant = (it.variantName || '').trim();
      const prodName = cleanProductNameForSpeech(it.productName);

      // Check if variant already contains units like '1L', '1 Liter', '500ml', '1kg'
      if (rawVariant) {
        const match = rawVariant.match(/^(\d+(?:\.\d+)?)\s*(l|litre|liter|kg|kilo|ml|gm|g)?/i);
        if (match) {
          const num = parseFloat(match[1] || '1');
          const unit = (match[2] || '').toLowerCase();
          const totalUnits = num * qty;

          let unitWord = '';
          if (unit.startsWith('l')) {
            unitWord = totalUnits === 1 ? 'liter' : 'liters';
          } else if (unit.startsWith('k')) {
            unitWord = totalUnits === 1 ? 'kilogram' : 'kilograms';
          } else if (unit === 'ml') {
            unitWord = 'milliliters';
          } else if (unit === 'gm' || unit === 'g') {
            unitWord = 'grams';
          } else {
            unitWord = rawVariant;
          }

          if (unitWord && unitWord !== rawVariant) {
            return `${totalUnits} ${unitWord} of ${prodName}`;
          }
        }
        return `${qty} ${qty > 1 ? 'bottles' : 'bottle'} of ${prodName} (${rawVariant})`;
      }

      return `${qty} ${qty > 1 ? 'bottles' : 'bottle'} of ${prodName}`;
    })
    .join(', and ');
}

/**
 * Main coordinator: Called when new order(s) are detected.
 * Tells the administrator:
 * "Hi Pavan! You received an order for 2 liters of Sesame oil, and 2 liters of Groundnut oil. Start packaging!"
 * Includes single-flight deduplication to completely eliminate double voices.
 */
export function triggerNewOrderAlert(newOrders: NewOrderAlertItem[]): void {
  if (!newOrders || newOrders.length === 0) return;

  // Filter out any orders that were already announced within the last 30 seconds
  const ordersToAnnounce = newOrders.filter((ord) => {
    const key = ord.orderNumber || ord.id;
    if (!key) return true;
    if (recentlyAnnouncedOrderKeys.has(key)) {
      return false; // Skip already announced order to avoid double voices
    }
    recentlyAnnouncedOrderKeys.add(key);
    setTimeout(() => {
      recentlyAnnouncedOrderKeys.delete(key);
    }, 30000);
    return true;
  });

  if (ordersToAnnounce.length === 0) return;

  const settings = getAudioNotifierSettings();

  // 1. Play 2-Second Chime immediately
  if (settings.soundEnabled) {
    playTwoSecondChime();
  }

  // 2. Prepare announcement text & speech queue
  if (settings.voiceEnabled) {
    if (ordersToAnnounce.length === 1 && ordersToAnnounce[0]) {
      const order = ordersToAnnounce[0];
      const itemsVoiceText = formatOrderItemsForVoice(order.items);
      const text = `Hi Pavan! You received an order for ${itemsVoiceText}. Start packaging!`;
      setTimeout(() => {
        speakOrderAnnouncement(text);
      }, 500);
    } else if (ordersToAnnounce.length <= 4) {
      setTimeout(() => {
        speakOrderAnnouncement(`Hi Pavan! You received ${ordersToAnnounce.length} new orders.`);
        ordersToAnnounce.forEach((order, index) => {
          const itemsVoiceText = formatOrderItemsForVoice(order.items);
          const text = `Order ${index + 1}: ${itemsVoiceText}. Start packaging!`;
          speakOrderAnnouncement(text);
        });
      }, 500);
    } else {
      const totalUnits = ordersToAnnounce.reduce(
        (acc, ord) => acc + (ord.items?.reduce((s, it) => s + it.quantity, 0) || 1),
        0
      );
      const firstItems = formatOrderItemsForVoice(ordersToAnnounce[0]?.items);
      const text = `Hi Pavan! You received ${ordersToAnnounce.length} new orders with ${totalUnits} total items. First order includes ${firstItems}. Start packaging!`;
      setTimeout(() => {
        speakOrderAnnouncement(text);
      }, 500);
    }
  }

  // 3. Background browser notification if window is hidden
  if (typeof document !== 'undefined' && document.hidden) {
    const previewSummary = ordersToAnnounce[0]?.items
      ? formatOrderItemsForVoice(ordersToAnnounce[0].items)
      : `${ordersToAnnounce.length} orders`;
    sendBrowserNotification(
      `🔔 ${ordersToAnnounce.length} New Order${ordersToAnnounce.length > 1 ? 's' : ''} Placed!`,
      `Hi Pavan! Order #${ordersToAnnounce[0]?.orderNumber}: ${previewSummary}. Start packaging!`,
      '/admin/orders'
    );
  }
}

// ── Cross-Window Real-Time Broadcast Channel ─────────────────────────────────
let orderChannel: BroadcastChannel | null = null;
try {
  if (typeof BroadcastChannel !== 'undefined') {
    orderChannel = new BroadcastChannel('sksa_orders_realtime_channel');
  }
} catch {
  // BroadcastChannel not available in isolated test environments
}

export function broadcastNewOrderPlaced(order: NewOrderAlertItem): void {
  try {
    const payload = { ...order, timestamp: Date.now() };
    if (orderChannel) {
      orderChannel.postMessage(payload);
    } else {
      localStorage.setItem('sksa_latest_placed_order', JSON.stringify(payload));
    }
  } catch {
    // silent fallback for isolated environments
  }
}

export function subscribeToNewOrderEvents(
  callback: (order: NewOrderAlertItem) => void
): () => void {
  // Use ONLY BroadcastChannel when available, falling back to StorageEvent ONLY if BroadcastChannel is missing.
  // This eliminates the double-firing issue where both storage and channel triggered simultaneously!
  if (orderChannel) {
    const channelHandler = (e: MessageEvent) => {
      if (e.data) {
        callback(e.data);
      }
    };
    orderChannel.addEventListener('message', channelHandler);
    return () => {
      if (orderChannel) {
        orderChannel.removeEventListener('message', channelHandler);
      }
    };
  }

  const storageHandler = (e: StorageEvent) => {
    if (e.key === 'sksa_latest_placed_order' && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue);
        callback(parsed);
      } catch {
        // ignore
      }
    }
  };

  window.addEventListener('storage', storageHandler);
  return () => {
    window.removeEventListener('storage', storageHandler);
  };
}
