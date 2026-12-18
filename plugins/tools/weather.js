import { fetchJson } from '../../lib/utils/http.js';

const CODES = {
  0: ['☀️', 'Clear sky'], 1: ['🌤️', 'Mainly clear'], 2: ['⛅', 'Partly cloudy'], 3: ['☁️', 'Overcast'],
  45: ['🌫️', 'Fog'], 48: ['🌫️', 'Rime fog'], 51: ['🌦️', 'Light drizzle'], 53: ['🌦️', 'Drizzle'], 55: ['🌦️', 'Heavy drizzle'],
  56: ['🌧️', 'Freezing drizzle'], 57: ['🌧️', 'Freezing drizzle'], 61: ['🌧️', 'Light rain'], 63: ['🌧️', 'Rain'], 65: ['🌧️', 'Heavy rain'],
  66: ['🌧️', 'Freezing rain'], 67: ['🌧️', 'Freezing rain'], 71: ['❄️', 'Light snow'], 73: ['❄️', 'Snow'], 75: ['❄️', 'Heavy snow'],
  77: ['❄️', 'Snow grains'], 80: ['🌦️', 'Light showers'], 81: ['🌦️', 'Showers'], 82: ['⛈️', 'Violent showers'],
  85: ['❄️', 'Snow showers'], 86: ['❄️', 'Snow showers'], 95: ['⛈️', 'Thunderstorm'], 96: ['⛈️', 'Thunderstorm with hail'], 99: ['⛈️', 'Thunderstorm with hail'],
};
const round = (n) => Math.round(Number(n));

export default {
  name: 'weather',
  aliases: ['w'],
  category: 'tools',
  description: 'Current weather and today forecast for a city.',
  usage: '{p}weather <city>',
  cooldown: 5000,
  async run(ctx) {
    const city = ctx.text;
    if (!city) return ctx.reply(`Usage: *${ctx.prefix}weather <city>*  e.g. *${ctx.prefix}weather Lagos*`);
    const geo = await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
    const place = geo?.results?.[0];
    if (!place) return ctx.reply(`🔍 I could not find a place called *${city}*.`);
    const query = new URLSearchParams({
      latitude: String(place.latitude),
      longitude: String(place.longitude),
      current: 'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m',
      daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max',
      timezone: 'auto',
      forecast_days: '1',
    });
    const weather = await fetchJson(`https://api.open-meteo.com/v1/forecast?${query}`);
    const cur = weather.current;
    const day = weather.daily;
    const [icon, label] = CODES[cur.weather_code] ?? ['🌡️', 'Unknown'];
    const placeName = [place.name, place.admin1, place.country].filter(Boolean).join(', ');
    await ctx.reply(
      `${icon} *${placeName}*\n_${label}_\n\n` +
        `🌡 Temperature: *${round(cur.temperature_2m)}°C* (feels like ${round(cur.apparent_temperature)}°C)\n` +
        `💧 Humidity: ${round(cur.relative_humidity_2m)}%\n` +
        `🌬 Wind: ${round(cur.wind_speed_10m)} km/h\n` +
        `🌧 Precipitation: ${cur.precipitation ?? 0} mm\n` +
        `📈 Today: ${round(day.temperature_2m_min?.[0])}°C to ${round(day.temperature_2m_max?.[0])}°C, rain chance ${day.precipitation_probability_max?.[0] ?? 0}%\n\n` +
        `_Data: open-meteo.com_`,
    );
  },
};
