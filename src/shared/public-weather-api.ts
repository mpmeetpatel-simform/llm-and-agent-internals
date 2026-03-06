/**
 * Free public weather/location helpers for tutorials.
 *
 * - Location: ipapi.co (IP-based city lookup)
 * - Weather: Open-Meteo (free, no API key)
 */

interface IpApiResponse {
  city?: string;
}

interface GeocodingResponse {
  results?: Array<{ name: string; latitude: number; longitude: number }>;
}

interface ForecastResponse {
  current?: {
    temperature_2m?: number;
    weather_code?: number;
    wind_speed_10m?: number;
  };
}

const WEATHER_CODE_LABELS: Record<number, string> = {
  0: "clear sky",
  1: "mainly clear",
  2: "partly cloudy",
  3: "overcast",
  45: "foggy",
  48: "depositing rime fog",
  51: "light drizzle",
  53: "moderate drizzle",
  55: "dense drizzle",
  61: "slight rain",
  63: "moderate rain",
  65: "heavy rain",
  71: "slight snow",
  73: "moderate snow",
  75: "heavy snow",
  80: "slight rain showers",
  81: "moderate rain showers",
  82: "violent rain showers",
  95: "thunderstorm",
};

export async function getLocationFromIp(): Promise<string> {
  const res = await fetch("https://ipapi.co/json/");
  if (!res.ok) throw new Error(`Location API error: ${res.status}`);

  const data = (await res.json()) as IpApiResponse;
  const city = data.city?.trim();
  if (!city) throw new Error("Could not detect city from IP API");

  return city;
}

export async function getWeatherForCity(city: string): Promise<string> {
  const geocodeUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const geocodeRes = await fetch(geocodeUrl);
  if (!geocodeRes.ok) throw new Error(`Geocoding API error: ${geocodeRes.status}`);

  const geocodeData = (await geocodeRes.json()) as GeocodingResponse;
  const place = geocodeData.results?.[0];
  if (!place) throw new Error(`Could not find coordinates for city: ${city}`);

  const forecastUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
    "&current=temperature_2m,weather_code,wind_speed_10m&wind_speed_unit=kmh&timezone=auto";
  const forecastRes = await fetch(forecastUrl);
  if (!forecastRes.ok) throw new Error(`Weather API error: ${forecastRes.status}`);

  const forecast = (await forecastRes.json()) as ForecastResponse;
  const current = forecast.current;
  if (!current || current.temperature_2m === undefined) {
    throw new Error("Weather data missing in API response");
  }

  const condition =
    current.weather_code !== undefined
      ? (WEATHER_CODE_LABELS[current.weather_code] ?? "unknown")
      : "unknown";
  const wind =
    current.wind_speed_10m !== undefined ? `${Math.round(current.wind_speed_10m)} km/h` : "unknown";

  return `The weather in ${place.name} is ${Math.round(current.temperature_2m)}°C, ${condition}, wind ${wind}.`;
}
