/**
 * Ambient Weather & Cold-Pressed Oil Purity Advisory Service
 *
 * Uses the free, zero-key public API: https://api.open-meteo.com/v1/forecast
 * Calculates real-time localized ambient temperatures and provides authentic
 * wood-pressed oil storage & natural crystallization advisories.
 */

export interface WeatherAdvisoryResult {
  temperatureC: number;
  isCrystallizationRange: boolean; // Below 24°C: pure coconut oil solidifies naturally
  advisoryType: 'coconut_crystallization' | 'optimal_storage' | 'warm_preservation';
  headline: string;
  advice: string;
  purityNotice: string;
}

const CACHE_KEY = 'vishkaraa_weather_advisory_cache';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

// Default regional center coordinates (fallback: Tamil Nadu, home of chekku extraction)
const DEFAULT_LAT = 13.0827;
const DEFAULT_LNG = 80.2707;

export async function fetchAmbientOilAdvisory(
  latitude: number = DEFAULT_LAT,
  longitude: number = DEFAULT_LNG
): Promise<WeatherAdvisoryResult> {
  const cacheKey = `${CACHE_KEY}_${latitude.toFixed(2)}_${longitude.toFixed(2)}`;

  try {
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Date.now() - parsed.timestamp < CACHE_TTL_MS) {
        return parsed.data;
      }
    }
  } catch {}

  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`,
      { headers: { Accept: 'application/json' } }
    );

    if (!res.ok) {
      throw new Error(`Weather API HTTP ${res.status}`);
    }

    const json = await res.json();
    const tempC = Math.round(json.current_weather?.temperature ?? 27);

    const isSolidifying = tempC < 24;

    let result: WeatherAdvisoryResult;

    if (isSolidifying) {
      result = {
        temperatureC: tempC,
        isCrystallizationRange: true,
        advisoryType: 'coconut_crystallization',
        headline: `Ambient ${tempC}°C: Authentic Cold-Pressed Crystallization`,
        advice:
          'Pure, unrefined wood-pressed coconut oil naturally solidifies below 24°C into velvety white crystals. Immerse the bottle in lukewarm water for 2 minutes to liquefy effortlessly.',
        purityNotice: '100% Zero-Paraffin Purity Proof: Adulterated or mineral-blended oils never solidify naturally at this temperature.',
      };
    } else if (tempC > 34) {
      result = {
        temperatureC: tempC,
        isCrystallizationRange: false,
        advisoryType: 'warm_preservation',
        headline: `Warm Ambient ${tempC}°C: Optimal Pantry Storage`,
        advice:
          'Keep your cold-pressed oils in a cool, shaded cupboard away from direct sunlight to preserve raw antioxidants, polyphenol enzymes, and delicate aromas.',
        purityNotice: 'Cold-pressed oils are 100% unrefined with zero chemical preservatives.',
      };
    } else {
      result = {
        temperatureC: tempC,
        isCrystallizationRange: false,
        advisoryType: 'optimal_storage',
        headline: `Optimal Ambient ${tempC}°C: Ideal Pouring Consistency`,
        advice:
          'Your ambient room temperature is ideal for direct drizzling, cooking, and Ayurvedic daily application.',
        purityNotice: 'Cold-pressed chekku extraction retains full natural vitamin E and micro-nutrients.',
      };
    }

    try {
      sessionStorage.setItem(
        cacheKey,
        JSON.stringify({ timestamp: Date.now(), data: result })
      );
    } catch {}

    return result;
  } catch (err) {
    // Fallback safe advisory
    return {
      temperatureC: 25,
      isCrystallizationRange: false,
      advisoryType: 'optimal_storage',
      headline: 'Authentic Wood-Pressed Storage Care',
      advice:
        'Store in a cool, dark cupboard. Cold-pressed oils retain raw nutrients and are sensitive to direct heat and light.',
      purityNotice: '100% Raw, Unrefined & Chemical-Free Chekku Extraction.',
    };
  }
}
