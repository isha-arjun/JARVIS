import { useCallback, useEffect, useState } from "react";
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Droplets, RefreshCw, Search, Sun, Wind } from "lucide-react";
import { describeWeatherCode, formatTemperature, type TemperatureUnit } from "./weather";

type Place = { name: string; admin1?: string; country?: string; latitude: number; longitude: number; timezone?: string };
type Forecast = {
  current: { temperature_2m: number; apparent_temperature: number; relative_humidity_2m: number; precipitation: number; weather_code: number; wind_speed_10m: number };
  daily: { time: string[]; weather_code: number[]; temperature_2m_max: number[]; temperature_2m_min: number[] };
};

function WeatherIcon({ code, size = 24 }: { code: number; size?: number }) {
  const props = { size, strokeWidth: 1.7 };
  if (code === 0) return <Sun {...props}/>;
  if (code <= 2) return <CloudSun {...props}/>;
  if (code === 3 || code === 45 || code === 48) return code >= 45 ? <CloudFog {...props}/> : <Cloud {...props}/>;
  if (code >= 51 && code <= 57) return <CloudDrizzle {...props}/>;
  if (code >= 61 && code <= 67 || code >= 80 && code <= 82) return <CloudRain {...props}/>;
  if (code >= 71 && code <= 86) return <CloudSnow {...props}/>;
  if (code >= 95) return <CloudLightning {...props}/>;
  return <Cloud {...props}/>;
}

export default function Weather() {
  const [city, setCity] = useState("Kolkata");
  const [place, setPlace] = useState<Place | null>(null);
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [unit, setUnit] = useState<TemperatureUnit>("celsius");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadWeather = useCallback(async (searchCity: string) => {
    const clean = searchCity.trim();
    if (!clean) { setError("Enter a city name."); return; }
    setLoading(true);
    setError("");
    try {
      const geoResponse = await fetch("https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(clean) + "&count=1&language=en&format=json");
      if (!geoResponse.ok) throw new Error("Location search is temporarily unavailable.");
      const geo = await geoResponse.json();
      const match: Place | undefined = geo.results?.[0];
      if (!match) throw new Error("Couldn't find that city. Try another spelling.");
      const params = new URLSearchParams({
        latitude: String(match.latitude),
        longitude: String(match.longitude),
        current: "temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m",
        daily: "weather_code,temperature_2m_max,temperature_2m_min",
        forecast_days: "5",
        timezone: "auto"
      });
      const weatherResponse = await fetch("https://api.open-meteo.com/v1/forecast?" + params.toString());
      if (!weatherResponse.ok) throw new Error("Weather data is temporarily unavailable.");
      const data = await weatherResponse.json();
      setPlace(match);
      setForecast(data);
      setCity(match.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load the forecast. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadWeather("Kolkata"); }, [loadWeather]);

  const temp = (value: number) => formatTemperature(value, unit);
  const locationLabel = place ? [place.name, place.admin1, place.country].filter(Boolean).join(", ") : "Finding location…";

  return (
    <article className="connection-card weather-card">
      <div className="connection-head">
        <div className="connection-icon"><CloudSun size={22}/></div>
        <div className="connection-title"><b>Weather</b><p>Live conditions and a five-day forecast · Open-Meteo</p></div>
        <span className="setting-pill">{forecast ? "LIVE DATA" : "WEATHER"}</span>
      </div>
      <form className="weather-search" onSubmit={e => { e.preventDefault(); void loadWeather(city); }}>
        <input aria-label="Search city for weather" value={city} onChange={e => setCity(e.target.value)} placeholder="Search a city…"/>
        <button className="secondary-button" type="submit" disabled={loading}><Search size={14}/> Search</button>
        <button className="icon-button" type="button" onClick={() => void loadWeather(city)} disabled={loading} title="Refresh forecast"><RefreshCw size={14}/></button>
      </form>
      {loading && <p className="empty">Fetching the latest forecast…</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {forecast && !loading && (
        <>
          <div className="weather-main">
            <div className="weather-now-icon"><WeatherIcon code={forecast.current.weather_code} size={42}/></div>
            <div className="weather-current">
              <small>{locationLabel}</small>
              <strong>{temp(forecast.current.temperature_2m)}</strong>
              <span>{describeWeatherCode(forecast.current.weather_code)}</span>
            </div>
            <div className="weather-unit">
              <button type="button" className={unit === "celsius" ? "active" : ""} onClick={() => setUnit("celsius")}>°C</button>
              <button type="button" className={unit === "fahrenheit" ? "active" : ""} onClick={() => setUnit("fahrenheit")}>°F</button>
            </div>
          </div>
          <p className="weather-feels">Feels like {temp(forecast.current.apparent_temperature)}</p>
          <div className="weather-stats">
            <div><Droplets size={15}/><small>Humidity</small><b>{forecast.current.relative_humidity_2m}%</b></div>
            <div><Wind size={15}/><small>Wind</small><b>{Math.round(forecast.current.wind_speed_10m)} km/h</b></div>
            <div><CloudRain size={15}/><small>Precipitation</small><b>{forecast.current.precipitation} mm</b></div>
          </div>
          <div className="weather-forecast">
            <div className="weather-forecast-heading">5-DAY FORECAST</div>
            <div className="weather-days">{forecast.daily.time.map((date, index) => (
              <div className="weather-day" key={date}>
                <small>{index === 0 ? "Today" : new Date(date + "T12:00:00").toLocaleDateString("en-US", { weekday: "short" })}</small>
                <WeatherIcon code={forecast.daily.weather_code[index]} size={20}/>
                <b>{temp(forecast.daily.temperature_2m_max[index])}</b>
                <span>{temp(forecast.daily.temperature_2m_min[index])}</span>
              </div>
            ))}</div>
          </div>
          <small className="weather-attribution">Weather data by Open-Meteo. Forecasts are estimates and may change.</small>
        </>
      )}
    </article>
  );
}
