const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

const form = document.getElementById('search-form');
const cityInput = document.getElementById('city-input');
const errorMsg = document.getElementById('error-msg');
const loadingEl = document.getElementById('loading');
const currentSection = document.getElementById('current-weather');
const forecastSection = document.getElementById('forecast-section');

// WMO weather interpretation codes → label + emoji
const WMO = {
  0:  ['Clear sky', '☀️'],
  1:  ['Mainly clear', '🌤️'],
  2:  ['Partly cloudy', '⛅'],
  3:  ['Overcast', '☁️'],
  45: ['Fog', '🌫️'],
  48: ['Icy fog', '🌫️'],
  51: ['Light drizzle', '🌦️'],
  53: ['Drizzle', '🌦️'],
  55: ['Heavy drizzle', '🌧️'],
  61: ['Slight rain', '🌧️'],
  63: ['Rain', '🌧️'],
  65: ['Heavy rain', '🌧️'],
  71: ['Slight snow', '🌨️'],
  73: ['Snow', '❄️'],
  75: ['Heavy snow', '❄️'],
  77: ['Snow grains', '🌨️'],
  80: ['Slight showers', '🌦️'],
  81: ['Showers', '🌧️'],
  82: ['Violent showers', '⛈️'],
  85: ['Snow showers', '🌨️'],
  86: ['Heavy snow showers', '❄️'],
  95: ['Thunderstorm', '⛈️'],
  96: ['Thunderstorm w/ hail', '⛈️'],
  99: ['Thunderstorm w/ heavy hail', '⛈️'],
};

function wmoLabel(code) {
  return (WMO[code] || ['Unknown', '🌡️'])[0];
}

function wmoEmoji(code) {
  return (WMO[code] || ['Unknown', '🌡️'])[1];
}

async function geocode(city) {
  const url = `${GEOCODE_URL}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Geocoding request failed.');
  const data = await res.json();
  if (!data.results || data.results.length === 0) {
    throw new Error(`City "${city}" not found. Try a different spelling.`);
  }
  const r = data.results[0];
  return { lat: r.latitude, lon: r.longitude, name: r.name, country: r.country };
}

async function fetchWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    timezone: 'auto',
    wind_speed_unit: 'mph',
  });
  const res = await fetch(`${FORECAST_URL}?${params}`);
  if (!res.ok) throw new Error('Weather request failed.');
  return res.json();
}

function showError(msg) {
  errorMsg.textContent = msg;
  errorMsg.classList.remove('hidden');
}

function clearState() {
  errorMsg.classList.add('hidden');
  errorMsg.textContent = '';
  currentSection.classList.add('hidden');
  forecastSection.classList.add('hidden');
}

function renderCurrent(location, current) {
  document.getElementById('city-name').textContent = location.name;
  document.getElementById('country').textContent = location.country;
  document.getElementById('weather-icon').textContent = wmoEmoji(current.weather_code);
  document.getElementById('weather-label').textContent = wmoLabel(current.weather_code);
  document.getElementById('temperature').textContent = `${Math.round(current.temperature_2m)}°C`;
  document.getElementById('feels-like').textContent = `${Math.round(current.apparent_temperature)}°C`;
  document.getElementById('humidity').textContent = `${current.relative_humidity_2m}%`;
  document.getElementById('wind-speed').textContent = `${Math.round(current.wind_speed_10m)} mph`;
  currentSection.classList.remove('hidden');
}

function renderForecast(daily) {
  const grid = document.getElementById('forecast-grid');
  grid.innerHTML = '';
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  daily.time.forEach((dateStr, i) => {
    const d = new Date(dateStr + 'T00:00:00');
    const dayName = i === 0 ? 'Today' : days[d.getDay()];
    const el = document.createElement('div');
    el.className = 'forecast-day';
    el.innerHTML = `
      <span class="day-name">${dayName}</span>
      <span class="day-icon">${wmoEmoji(daily.weather_code[i])}</span>
      <span class="day-high">${Math.round(daily.temperature_2m_max[i])}°</span>
      <span class="day-low">${Math.round(daily.temperature_2m_min[i])}°</span>
    `;
    grid.appendChild(el);
  });

  forecastSection.classList.remove('hidden');
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;

  clearState();
  loadingEl.classList.remove('hidden');

  try {
    const location = await geocode(city);
    const weather = await fetchWeather(location.lat, location.lon);
    renderCurrent(location, weather.current);
    renderForecast(weather.daily);
  } catch (err) {
    showError(err.message);
  } finally {
    loadingEl.classList.add('hidden');
  }
});
