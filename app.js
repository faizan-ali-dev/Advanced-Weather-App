/**
 * AeroCast - Advanced Weather App Core Controller
 * Written by Muhammad Junaid
 * F22BINFT1M01005
 */

// Application State
const state = {
  currentCity: {
    name: 'Bahawalpur',
    country: 'Pakistan',
    lat: 29.3956,
    lon: 71.6836,
    timezone: 'Asia/Karachi'
  },
  tempUnit: 'C', // 'C' or 'F'
  windUnit: 'kmh', // 'kmh' or 'mph'
  autoplayNarration: false,
  apiProvider: 'open-meteo', // 'open-meteo' or 'openweathermap'
  apiKey: '',
  recentSearches: [],
  currentWeather: null,
  currentForecast: null,
  selectedForecastDayIndex: null, // null means current weather, 0-6 means forecast day index
  speechUtterance: null,
  speechSynthesisSupported: 'speechSynthesis' in window,
  speechRecognitionSupported: 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window,
  recognition: null
};

// UI Elements
const el = {
  searchInput: document.getElementById('search-input'),
  searchForm: document.getElementById('search-form'),
  searchBtn: document.getElementById('search-btn'),
  voiceSearchBtn: document.getElementById('voice-search-btn'),
  searchSuggestions: document.getElementById('search-suggestions'),
  settingsToggleBtn: document.getElementById('settings-toggle-btn'),
  settingsModal: document.getElementById('settings-modal'),
  settingsCloseBtn: document.getElementById('settings-close-btn'),
  settingsSaveBtn: document.getElementById('settings-save-btn'),
  backToCurrentBtn: document.getElementById('back-to-current-btn'),
  
  // Settings Inputs
  unitCelsiusBtn: document.getElementById('unit-celsius-btn'),
  unitFahrenheitBtn: document.getElementById('unit-fahrenheit-btn'),
  unitKmhBtn: document.getElementById('unit-kmh-btn'),
  unitMphBtn: document.getElementById('unit-mph-btn'),
  autoplayToggleBtn: document.getElementById('autoplay-toggle-btn'),
  autoplayToggleCircle: document.getElementById('autoplay-toggle-circle'),
  apiProviderSelect: document.getElementById('api-provider-select'),
  apiKeyInput: document.getElementById('api-key-input'),
  
  // Weather Display Fields
  weatherLocation: document.getElementById('weather-location'),
  weatherDate: document.getElementById('weather-date'),
  weatherTime: document.getElementById('weather-time'),
  weatherTemp: document.getElementById('weather-temp'),
  weatherUnit: document.getElementById('weather-unit'),
  weatherDesc: document.getElementById('weather-desc'),
  weatherIconContainer: document.getElementById('weather-icon-container'),
  weatherTempMax: document.getElementById('weather-temp-max'),
  weatherTempMin: document.getElementById('weather-temp-min'),
  
  // Detailed Metrics
  metricHumidity: document.getElementById('metric-humidity'),
  metricHumidityDesc: document.getElementById('metric-humidity-desc'),
  metricWind: document.getElementById('metric-wind'),
  metricWindUnit: document.getElementById('metric-wind-unit'),
  metricWindDir: document.getElementById('metric-wind-dir'),
  metricUv: document.getElementById('metric-uv'),
  metricUvDesc: document.getElementById('metric-uv-desc'),
  metricPressure: document.getElementById('metric-pressure'),
  metricPressureDesc: document.getElementById('metric-pressure-desc'),
  metricCloudiness: document.getElementById('metric-cloudiness'),
  metricCloudDesc: document.getElementById('metric-cloud-desc'),
  metricSunrise: document.getElementById('metric-sunrise'),
  metricSunset: document.getElementById('metric-sunset'),
  
  // Forecast Cards Container
  forecastCardsContainer: document.getElementById('forecast-cards-container'),
  recentSearchesList: document.getElementById('recent-searches-list'),
  
  // Quotes
  quoteCard: document.getElementById('quote-card'),
  quoteText: document.getElementById('quote-text'),
  quoteAuthor: document.getElementById('quote-author'),
  
  // TTS Controls
  voiceSelect: document.getElementById('voice-select'),
  speechRate: document.getElementById('speech-rate'),
  rateValue: document.getElementById('rate-value'),
  speechPitch: document.getElementById('speech-pitch'),
  pitchValue: document.getElementById('pitch-value'),
  voiceSpeakBtn: document.getElementById('voice-speak-btn'),
  voicePauseBtn: document.getElementById('voice-pause-btn'),
  voiceStopBtn: document.getElementById('voice-stop-btn'),
  voiceNarrateQuickBtn: document.getElementById('voice-narrate-quick-btn'),
  speechStatus: document.getElementById('speech-status'),
  
  // Background Canvas
  weatherCanvas: document.getElementById('weather-canvas'),
  
  // Modals / Overlays
  voiceInputModal: document.getElementById('voice-input-modal'),
  voiceRecognizedText: document.getElementById('voice-recognized-text'),
  voiceCancelBtn: document.getElementById('voice-cancel-btn'),
  errorToast: document.getElementById('error-toast'),
  errorTitle: document.getElementById('error-title'),
  errorMessage: document.getElementById('error-message'),
  errorCloseBtn: document.getElementById('error-close-btn'),
  clearCacheBtn: document.getElementById('clear-cache-btn')
};

// WMO Weather Codes Interpretation Table
const WMO_CODES = {
  0: { text: 'Clear Sky', theme: 'sunny', icon: 'sun' },
  1: { text: 'Mainly Clear', theme: 'sunny', icon: 'cloud-sun' },
  2: { text: 'Partly Cloudy', theme: 'cloudy', icon: 'cloud-sun' },
  3: { text: 'Overcast', theme: 'cloudy', icon: 'cloud' },
  45: { text: 'Foggy', theme: 'foggy', icon: 'cloud-fog' },
  48: { text: 'Depositing Rime Fog', theme: 'foggy', icon: 'cloud-fog' },
  51: { text: 'Light Drizzle', theme: 'rainy', icon: 'cloud-drizzle' },
  53: { text: 'Moderate Drizzle', theme: 'rainy', icon: 'cloud-drizzle' },
  55: { text: 'Dense Drizzle', theme: 'rainy', icon: 'cloud-drizzle' },
  56: { text: 'Light Freezing Drizzle', theme: 'snowy', icon: 'cloud-snow' },
  57: { text: 'Dense Freezing Drizzle', theme: 'snowy', icon: 'cloud-snow' },
  61: { text: 'Slight Rain', theme: 'rainy', icon: 'cloud-rain' },
  63: { text: 'Moderate Rain', theme: 'rainy', icon: 'cloud-rain' },
  65: { text: 'Heavy Rain', theme: 'rainy', icon: 'cloud-rain-wind' },
  66: { text: 'Light Freezing Rain', theme: 'snowy', icon: 'cloud-snow' },
  67: { text: 'Heavy Freezing Rain', theme: 'snowy', icon: 'cloud-snow' },
  71: { text: 'Slight Snowfall', theme: 'snowy', icon: 'snowflake' },
  73: { text: 'Moderate Snowfall', theme: 'snowy', icon: 'snowflake' },
  75: { text: 'Heavy Snowfall', theme: 'snowy', icon: 'snowflake' },
  77: { text: 'Snow Grains', theme: 'snowy', icon: 'snowflake' },
  80: { text: 'Slight Rain Showers', theme: 'rainy', icon: 'cloud-rain' },
  81: { text: 'Moderate Rain Showers', theme: 'rainy', icon: 'cloud-rain' },
  82: { text: 'Violent Rain Showers', theme: 'rainy', icon: 'cloud-rain-wind' },
  85: { text: 'Slight Snow Showers', theme: 'snowy', icon: 'cloud-snow' },
  86: { text: 'Heavy Snow Showers', theme: 'snowy', icon: 'cloud-snow' },
  95: { text: 'Thunderstorm', theme: 'stormy', icon: 'cloud-lightning' },
  96: { text: 'Thunderstorm with Hail', theme: 'stormy', icon: 'cloud-lightning' },
  99: { text: 'Thunderstorm with Heavy Hail', theme: 'stormy', icon: 'cloud-lightning' }
};

// Motivational Quotes Database
const QUOTES = {
  sunny: [
    { text: "Keep your face always toward the sunshine - and shadows will fall behind you.", author: "Walt Whitman" },
    { text: "Live in the sunshine, swim the sea, drink the wild air.", author: "Ralph Waldo Emerson" },
    { text: "Sunshine is a welcome thing. It brings a lot of brightness.", author: "Jimmie Davis" },
    { text: "A cloudy day is no match for a sunny disposition.", author: "William Arthur Ward" }
  ],
  cloudy: [
    { text: "Behind every cloud is another cloud. No, wait, it's a silver lining!", author: "Unknown" },
    { text: "Clouds in the sky very much resemble the thoughts in our minds.", author: "Anamika Mishra" },
    { text: "There is a silver lining in every cloud, you just have to look hard enough.", author: "Unknown" },
    { text: "Clouds are on top for a reason. They float above the chaos.", author: "Unknown" }
  ],
  rainy: [
    { text: "Some people feel the rain. Others just get wet.", author: "Bob Marley" },
    { text: "The nice thing about rain is that it clean the air.", author: "Unknown" },
    { text: "Let the rain kiss you. Let the rain beat upon your head with liquid silver drops.", author: "Langston Hughes" },
    { text: "Life isn't about waiting for the storm to pass, it's about learning to dance in the rain.", author: "Vivian Greene" }
  ],
  snowy: [
    { text: "To appreciate the beauty of a snowflake it is necessary to stand out in the cold.", author: "Aristotle" },
    { text: "Snowflakes are one of nature's most fragile things, but look what they can do when they stick together.", author: "Vesta M. Kelly" },
    { text: "Kindness is like snow. It beautifies everything it covers.", author: "Kahlil Gibran" },
    { text: "Winter is the time for comfort, for good food and warmth.", author: "Edith Sitwell" }
  ],
  stormy: [
    { text: "Quiet minds can cope with difficulties; quiet weather cannot withstand storms.", author: "Unknown" },
    { text: "Storms make trees take deeper roots.", author: "Dolly Parton" },
    { text: "I am not afraid of storms, for I am learning how to sail my ship.", author: "Louisa May Alcott" }
  ],
  night: [
    { text: "The stars don't shine for the world to see. They shine to light up the dark.", author: "Unknown" },
    { text: "I have loved the stars too fondly to be fearful of the night.", author: "Sarah Williams" },
    { text: "The darker the night, the brighter the stars.", author: "Fyodor Dostoevsky" }
  ],
  foggy: [
    { text: "On a foggy day, you must trust the road ahead, step by step.", author: "Unknown" },
    { text: "Fog is just clouds that couldn't fly any higher.", author: "Unknown" }
  ],
  general: [
    { text: "Wherever you go, no matter what the weather, always bring your own sunshine.", author: "Anthony J. D'Angelo" },
    { text: "There is no such thing as bad weather, only different kinds of good weather.", author: "John Ruskin" }
  ]
};

// ----------------------------------------------------
// INITIALIZATION
// ----------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  loadPreferences();
  initRecentSearchesUI();
  initSpeechSynthesis();
  initSpeechRecognition();
  
  // Set up event listeners
  setupEventListeners();
  
  // Trigger initial search for default city
  performSearch(state.currentCity);
});

// ----------------------------------------------------
// EVENT LISTENERS
// ----------------------------------------------------
function setupEventListeners() {
  // Search submit
  el.searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const query = el.searchInput.value.trim();
    if (query) {
      searchCityByName(query);
    }
  });

  // Dynamic Suggestion Search (Debounced)
  let debounceTimeout;
  el.searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimeout);
    const query = el.searchInput.value.trim();
    if (query.length < 2) {
      el.searchSuggestions.classList.add('hidden');
      return;
    }
    debounceTimeout = setTimeout(() => {
      fetchCitySuggestions(query);
    }, 300);
  });

  // Hide suggestions dropdown on click outside
  document.addEventListener('click', (e) => {
    if (!el.searchForm.contains(e.target) && !el.searchSuggestions.contains(e.target)) {
      el.searchSuggestions.classList.add('hidden');
    }
  });

  // Settings Modal Toggle
  el.settingsToggleBtn.addEventListener('click', () => {
    // Fill settings modal with current states
    updateSettingsModalUI();
    el.settingsModal.classList.add('modal-show');
  });

  el.settingsCloseBtn.addEventListener('click', () => {
    el.settingsModal.classList.remove('modal-show');
  });

  // Close modal on background click
  el.settingsModal.addEventListener('click', (e) => {
    if (e.target === el.settingsModal) {
      el.settingsModal.classList.remove('modal-show');
    }
  });

  // Units Buttons Selection
  el.unitCelsiusBtn.addEventListener('click', () => setTempUnitSelection('C'));
  el.unitFahrenheitBtn.addEventListener('click', () => setTempUnitSelection('F'));
  el.unitKmhBtn.addEventListener('click', () => setWindUnitSelection('kmh'));
  el.unitMphBtn.addEventListener('click', () => setWindUnitSelection('mph'));
  
  // Autoplay button
  el.autoplayToggleBtn.addEventListener('click', () => {
    state.autoplayNarration = !state.autoplayNarration;
    updateAutoplayToggleUI();
  });

  // API selection change
  el.apiProviderSelect.addEventListener('change', (e) => {
    const provider = e.target.value;
    if (provider === 'openweathermap') {
      el.apiKeyInput.classList.remove('hidden');
    } else {
      el.apiKeyInput.classList.add('hidden');
    }
  });

  // Settings Save
  el.settingsSaveBtn.addEventListener('click', () => {
    savePreferences();
    el.settingsModal.classList.remove('modal-show');
    
    // Refresh weather search with updated settings
    performSearch(state.currentCity);
  });

  // TTS Controls
  if (state.speechSynthesisSupported) {
    el.voiceSpeakBtn.addEventListener('click', () => {
      if (window.speechSynthesis.speaking) {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
          updateSpeechControlsUI('speaking');
        }
      } else {
        speakWeatherReport();
      }
    });

    el.voicePauseBtn.addEventListener('click', () => {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.pause();
        updateSpeechControlsUI('paused');
      }
    });

    el.voiceStopBtn.addEventListener('click', () => {
      window.speechSynthesis.cancel();
      updateSpeechControlsUI('stopped');
    });

    el.voiceNarrateQuickBtn.addEventListener('click', () => {
      speakWeatherReport();
    });

    // Speed / Pitch controls
    el.speechRate.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value).toFixed(1);
      el.rateValue.textContent = val + 'x';
    });
    
    el.speechPitch.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value).toFixed(1);
      el.pitchValue.textContent = val + 'x';
    });
    
    // Stop speaking when user changes voice selection
    el.voiceSelect.addEventListener('change', () => {
      window.speechSynthesis.cancel();
      updateSpeechControlsUI('stopped');
    });
  } else {
    // Disable elements
    el.voiceSpeakBtn.disabled = true;
    el.voiceNarrateQuickBtn.disabled = true;
    el.speechStatus.textContent = "Status: Text-to-Speech not supported in this browser";
  }

  // Voice Search Button (STT)
  el.voiceSearchBtn.addEventListener('click', () => {
    startVoiceRecognition();
  });

  el.voiceCancelBtn.addEventListener('click', () => {
    if (state.recognition) {
      state.recognition.stop();
    }
    el.voiceInputModal.classList.remove('modal-show');
  });

  // Error Close Button
  el.errorCloseBtn.addEventListener('click', () => {
    hideErrorToast();
  });
  el.errorToast.addEventListener('click', () => {
    hideErrorToast();
  });

  // Clear cache/Reset button
  el.clearCacheBtn.addEventListener('click', (e) => {
    e.preventDefault();
    if (confirm("Reset application to defaults? This clears history and custom key configuration.")) {
      localStorage.clear();
      window.location.reload();
    }
  });

  // Back to Current click handler
  el.backToCurrentBtn.addEventListener('click', () => {
    state.selectedForecastDayIndex = null;
    if (state.currentWeather && state.currentForecast) {
      renderWeatherData(state.currentCity, { current: state.currentWeather, forecast: state.currentForecast });
    }
  });
}

// ----------------------------------------------------
// DYNAMIC VISUAL EFFECTS (THEMES & PARTICLES)
// ----------------------------------------------------
function updateWeatherVisuals(theme) {
  // 1. Update body theme class
  document.body.className = '';
  document.body.classList.add(`theme-${theme}`);

  // 2. Clear canvas
  el.weatherCanvas.innerHTML = '';
  
  // Clean active interval timers
  if (window.stormInterval) {
    clearInterval(window.stormInterval);
    window.stormInterval = null;
  }

  const canvas = el.weatherCanvas;
  
  // 3. Spawn particles based on theme
  if (theme === 'rainy') {
    spawnRainDrops(canvas, 60);
  } else if (theme === 'snowy') {
    spawnSnowflakes(canvas, 45);
  } else if (theme === 'night') {
    spawnTwinklingStars(canvas, 60);
  } else if (theme === 'sunny') {
    const ray = document.createElement('div');
    ray.className = 'sun-ray-glow';
    canvas.appendChild(ray);
  } else if (theme === 'stormy') {
    spawnRainDrops(canvas, 80);
    // Add lightning trigger
    const flashDiv = document.createElement('div');
    flashDiv.className = 'lightning-flash';
    canvas.appendChild(flashDiv);
    
    window.stormInterval = setInterval(() => {
      flashDiv.classList.add('flash-active');
      setTimeout(() => flashDiv.classList.remove('flash-active'), 500);
    }, 7000 + Math.random() * 8000);
  } else if (theme === 'cloudy' || theme === 'foggy') {
    spawnCloudsDrifters(canvas, 4);
  }
}

function spawnRainDrops(canvas, count) {
  for (let i = 0; i < count; i++) {
    const drop = document.createElement('div');
    drop.className = 'rain-drop';
    drop.style.left = Math.random() * 100 + 'vw';
    drop.style.animationDelay = Math.random() * 1.5 + 's';
    drop.style.animationDuration = 0.8 + Math.random() * 0.7 + 's';
    canvas.appendChild(drop);
  }
}

function spawnSnowflakes(canvas, count) {
  for (let i = 0; i < count; i++) {
    const flake = document.createElement('div');
    flake.className = 'snowflake';
    const size = 3 + Math.random() * 7;
    flake.style.width = size + 'px';
    flake.style.height = size + 'px';
    flake.style.left = Math.random() * 100 + 'vw';
    flake.style.animationDelay = Math.random() * 4 + 's';
    flake.style.animationDuration = 3 + Math.random() * 3 + 's';
    canvas.appendChild(flake);
  }
}

function spawnTwinklingStars(canvas, count) {
  for (let i = 0; i < count; i++) {
    const star = document.createElement('div');
    star.className = 'star';
    star.style.left = Math.random() * 100 + 'vw';
    star.style.top = Math.random() * 80 + 'vh';
    star.style.animationDelay = Math.random() * 3 + 's';
    canvas.appendChild(star);
  }
}

function spawnCloudsDrifters(canvas, count) {
  for (let i = 0; i < count; i++) {
    const drifter = document.createElement('div');
    drifter.className = 'cloud-drifter';
    
    // Create random cloud SVGs
    drifter.innerHTML = `
      <svg width="${200 + Math.random() * 150}" height="100" viewBox="0 0 200 100" fill="currentColor" class="text-slate-100">
        <path d="M 50 80 Q 20 80 20 50 Q 20 20 50 20 Q 70 20 80 35 Q 100 10 130 10 Q 170 10 170 45 Q 190 45 190 65 Q 190 80 170 80 Z" />
      </svg>
    `;
    drifter.style.top = 5 + Math.random() * 40 + 'vh';
    drifter.style.animationDelay = -Math.random() * 120 + 's'; // random startup positions
    drifter.style.animationDuration = 90 + Math.random() * 80 + 's';
    canvas.appendChild(drifter);
  }
}

// ----------------------------------------------------
// CITY SEARCH & AUTOCOMPLETE LOGIC
// ----------------------------------------------------
async function fetchCitySuggestions(query) {
  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`);
    if (!res.ok) throw new Error("Autocomplete lookup failed");
    
    const data = await res.json();
    
    if (data.results && data.results.length > 0) {
      renderSuggestions(data.results);
    } else {
      el.searchSuggestions.classList.add('hidden');
    }
  } catch (err) {
    console.error("Suggestions error:", err);
  }
}

function renderSuggestions(cities) {
  el.searchSuggestions.innerHTML = '';
  
  cities.forEach(city => {
    const item = document.createElement('div');
    item.className = 'suggestion-item px-4 py-2.5 text-sm cursor-pointer border-b border-slate-800/40 last:border-0 flex items-center justify-between text-slate-300';
    
    const regionName = [city.admin1, city.country].filter(Boolean).join(', ');
    
    item.innerHTML = `
      <div class="flex flex-col">
        <span class="font-semibold text-white">${city.name}</span>
        <span class="text-xs text-slate-400">${regionName}</span>
      </div>
      <div class="text-[10px] text-sky-400 bg-sky-950/80 px-2 py-0.5 rounded-full border border-sky-900/30">
        Lat: ${city.latitude.toFixed(2)}
      </div>
    `;
    
    item.addEventListener('click', () => {
      const selected = {
        name: city.name,
        country: city.country,
        lat: city.latitude,
        lon: city.longitude,
        timezone: city.timezone || 'UTC'
      };
      
      el.searchInput.value = '';
      el.searchSuggestions.classList.add('hidden');
      performSearch(selected);
    });
    
    el.searchSuggestions.appendChild(item);
  });
  
  el.searchSuggestions.classList.remove('hidden');
}

async function searchCityByName(cityName) {
  try {
    // Trigger loader animations
    el.weatherLocation.textContent = "Locating...";
    
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`);
    if (!res.ok) throw new Error("Search geocode connection error");
    
    const data = await res.json();
    
    if (data.results && data.results.length > 0) {
      const city = data.results[0];
      const selected = {
        name: city.name,
        country: city.country,
        lat: city.latitude,
        lon: city.longitude,
        timezone: city.timezone || 'UTC'
      };
      performSearch(selected);
    } else {
      el.weatherLocation.textContent = state.currentCity.name + ", " + state.currentCity.country;
      showErrorToast("City Not Found", `Could not find "${cityName}". Please check the spelling.`);
    }
  } catch (err) {
    el.weatherLocation.textContent = state.currentCity.name + ", " + state.currentCity.country;
    showErrorToast("API Failure", "Failed to reach the geocoding service. Verify your connection.");
  }
}

// ----------------------------------------------------
// CORE WEATHER SEARCH & DATA FETCH
// ----------------------------------------------------
async function performSearch(cityData) {
  try {
    // Show skeleton loadings or animations
    setLoadingState(true);
    
    // Save current city selection
    state.currentCity = cityData;
    state.selectedForecastDayIndex = null;
    
    let weatherData;
    
    if (state.apiProvider === 'openweathermap' && state.apiKey) {
      weatherData = await fetchFromOpenWeatherMap(cityData);
    } else {
      weatherData = await fetchFromOpenMeteo(cityData);
    }
    
    // Save details
    state.currentWeather = weatherData.current;
    state.currentForecast = weatherData.forecast;
    
    // Add to recent search cache
    addToRecentSearches(cityData);
    
    // Render information
    renderWeatherData(cityData, weatherData);
    
    // Auto-narration
    if (state.autoplayNarration) {
      // Delay slightly to give UI time to settle
      setTimeout(() => {
        speakWeatherReport();
      }, 1000);
    }
    
    setLoadingState(false);
  } catch (err) {
    setLoadingState(false);
    console.error("Weather fetch failure:", err);
    showErrorToast("Weather Fetch Failed", err.message || "An error occurred retrieving data.");
  }
}

async function fetchFromOpenMeteo(city) {
  const tempUnitParam = state.tempUnit === 'F' ? 'fahrenheit' : 'celsius';
  const windUnitParam = state.windUnit === 'mph' ? 'mph' : 'kmh';
  
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,wind_speed_10m_max,wind_direction_10m_dominant,relative_humidity_2m_mean,pressure_msl_mean,cloud_cover_mean&timezone=${encodeURIComponent(city.timezone)}&temperature_unit=${tempUnitParam}&wind_speed_unit=${windUnitParam}`;
  
  const res = await fetch(url);
  if (!res.ok) throw new Error("Open-Meteo weather API request failed");
  
  const data = await res.json();
  
  // Format received values into unified format
  return {
    current: {
      temp: Math.round(data.current.temperature_2m),
      apparentTemp: Math.round(data.current.apparent_temperature),
      humidity: data.current.relative_humidity_2m,
      windSpeed: Math.round(data.current.wind_speed_10m),
      windDir: data.current.wind_direction_10m,
      uvIndex: Math.round(data.daily.uv_index_max[0] || 0),
      pressure: Math.round(data.current.pressure_msl),
      cloudCover: data.current.cloud_cover,
      weatherCode: data.current.weather_code,
      isDay: data.current.is_day === 1,
      sunrise: formatSunTime(data.daily.sunrise[0]),
      sunset: formatSunTime(data.daily.sunset[0]),
      tempMax: Math.round(data.daily.temperature_2m_max[0]),
      tempMin: Math.round(data.daily.temperature_2m_min[0])
    },
    forecast: data.daily.time.map((timeStr, idx) => ({
      date: timeStr,
      tempMax: Math.round(data.daily.temperature_2m_max[idx]),
      tempMin: Math.round(data.daily.temperature_2m_min[idx]),
      temp: Math.round((data.daily.temperature_2m_max[idx] + data.daily.temperature_2m_min[idx]) / 2),
      apparentTemp: Math.round((data.daily.temperature_2m_max[idx] + data.daily.temperature_2m_min[idx]) / 2),
      weatherCode: data.daily.weather_code[idx],
      sunrise: formatSunTime(data.daily.sunrise[idx]),
      sunset: formatSunTime(data.daily.sunset[idx]),
      uvIndex: Math.round(data.daily.uv_index_max[idx] || 0),
      windSpeed: Math.round(data.daily.wind_speed_10m_max[idx]),
      windDir: data.daily.wind_direction_10m_dominant[idx],
      humidity: Math.round(data.daily.relative_humidity_2m_mean[idx]),
      pressure: Math.round(data.daily.pressure_msl_mean[idx]),
      cloudCover: Math.round(data.daily.cloud_cover_mean[idx]),
      isDay: true
    }))
  };
}

async function fetchFromOpenWeatherMap(city) {
  const units = state.tempUnit === 'F' ? 'imperial' : 'metric';
  const currentUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${city.lat}&lon=${city.lon}&units=${units}&appid=${state.apiKey}`;
  const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${city.lat}&lon=${city.lon}&units=${units}&appid=${state.apiKey}`;
  
  const [currRes, foreRes] = await Promise.all([
    fetch(currentUrl),
    fetch(forecastUrl)
  ]);
  
  if (!currRes.ok || !foreRes.ok) {
    throw new Error("Invalid OpenWeatherMap API key or query failure");
  }
  
  const currData = await currRes.json();
  const foreData = await foreRes.json();
  
  // Map OWM conditions code to WMO values
  const owmId = currData.weather[0].id;
  const wmoCode = mapOwmToWmo(owmId);
  const isDay = currData.dt > currData.sys.sunrise && currData.dt < currData.sys.sunset;
  
  // Format sunset/sunrise
  const formatTime = (epoch) => {
    const d = new Date(epoch * 1000);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  
  // Map daily forecast (group by date)
  const dailyForecasts = {};
  foreData.list.forEach(item => {
    const dateStr = item.dt_txt.split(' ')[0];
    if (!dailyForecasts[dateStr]) {
      dailyForecasts[dateStr] = {
        temps: [],
        codes: [],
        humidities: [],
        windSpeeds: [],
        windDirs: [],
        pressures: [],
        clouds: []
      };
    }
    dailyForecasts[dateStr].temps.push(item.main.temp);
    dailyForecasts[dateStr].codes.push(item.weather[0].id);
    dailyForecasts[dateStr].humidities.push(item.main.humidity);
    dailyForecasts[dateStr].windSpeeds.push(item.wind.speed);
    dailyForecasts[dateStr].windDirs.push(item.wind.deg);
    dailyForecasts[dateStr].pressures.push(item.main.pressure);
    dailyForecasts[dateStr].clouds.push(item.clouds.all);
  });
  
  const forecastMapped = Object.keys(dailyForecasts).slice(0, 7).map(dateStr => {
    const temps = dailyForecasts[dateStr].temps;
    const codes = dailyForecasts[dateStr].codes;
    const humidities = dailyForecasts[dateStr].humidities;
    const windSpeeds = dailyForecasts[dateStr].windSpeeds;
    const windDirs = dailyForecasts[dateStr].windDirs;
    const pressures = dailyForecasts[dateStr].pressures;
    const clouds = dailyForecasts[dateStr].clouds;
    
    const avgCode = mapOwmToWmo(codes[Math.floor(codes.length / 2)]);
    const tempMax = Math.max(...temps);
    const tempMin = Math.min(...temps);
    
    const avg = arr => arr.reduce((sum, val) => sum + val, 0) / arr.length;
    
    return {
      date: dateStr,
      tempMax: Math.round(tempMax),
      tempMin: Math.round(tempMin),
      temp: Math.round(avg(temps)),
      apparentTemp: Math.round(avg(temps)),
      weatherCode: avgCode,
      humidity: Math.round(avg(humidities)),
      windSpeed: Math.round(avg(windSpeeds) * (state.windUnit === 'kmh' && units === 'imperial' ? 1.60934 : 1)),
      windDir: Math.round(avg(windDirs)),
      uvIndex: 0,
      pressure: Math.round(avg(pressures)),
      cloudCover: Math.round(avg(clouds)),
      sunrise: '--:--',
      sunset: '--:--',
      isDay: true
    };
  });
  
  return {
    current: {
      temp: Math.round(currData.main.temp),
      apparentTemp: Math.round(currData.main.feels_like),
      humidity: currData.main.humidity,
      windSpeed: Math.round(currData.wind.speed * (state.windUnit === 'kmh' && units === 'imperial' ? 1.60934 : 1)), // adjust units
      windDir: currData.wind.deg,
      uvIndex: 0, // UV index is not free in standard OWM APIs
      pressure: currData.main.pressure,
      cloudCover: currData.clouds.all,
      weatherCode: wmoCode,
      isDay: isDay,
      sunrise: formatTime(currData.sys.sunrise),
      sunset: formatTime(currData.sys.sunset),
      tempMax: Math.round(currData.main.temp_max),
      tempMin: Math.round(currData.main.temp_min)
    },
    forecast: forecastMapped
  };
}

// ----------------------------------------------------
// UI RENDERING MODULES
// ----------------------------------------------------
function renderWeatherData(city, data) {
  const isForecastSelected = state.selectedForecastDayIndex !== null;
  const activeWeather = isForecastSelected
    ? data.forecast[state.selectedForecastDayIndex]
    : data.current;
  
  const config = WMO_CODES[activeWeather.weatherCode] || { text: 'Unknown Conditions', theme: 'cloudy', icon: 'cloud' };
  
  // 1. Update Core Metadata & Back-to-current button visibility
  el.weatherLocation.textContent = `${city.name}, ${city.country}`;
  
  if (isForecastSelected) {
    el.backToCurrentBtn.classList.remove('hidden');
    el.weatherDate.textContent = getFormattedDate(activeWeather.date);
    el.weatherTime.textContent = 'FORECAST';
    if (window.cityClockInterval) clearInterval(window.cityClockInterval);
  } else {
    el.backToCurrentBtn.classList.add('hidden');
    el.weatherDate.textContent = getFormattedDate();
    el.weatherTime.textContent = getFormattedTime(city.timezone);
    
    // Start clock timer for city timezone
    if (window.cityClockInterval) clearInterval(window.cityClockInterval);
    window.cityClockInterval = setInterval(() => {
      el.weatherTime.textContent = getFormattedTime(city.timezone);
    }, 30000);
  }
  
  // 2. Weather primary panel
  el.weatherTemp.textContent = activeWeather.temp;
  el.weatherUnit.textContent = `°${state.tempUnit}`;
  el.weatherDesc.textContent = config.text;
  el.weatherTempMax.textContent = `${activeWeather.tempMax}°`;
  el.weatherTempMin.textContent = `${activeWeather.tempMin}°`;
  
  // Update Big SVG Icon
  el.weatherIconContainer.innerHTML = generateWeatherSVG(config.icon);
  
  // 3. Render Detailed Metrics
  el.metricHumidity.textContent = activeWeather.humidity;
  el.metricHumidityDesc.textContent = getHumidityDescription(activeWeather.humidity);
  
  el.metricWind.textContent = activeWeather.windSpeed;
  el.metricWindUnit.textContent = state.windUnit === 'mph' ? 'mph' : 'km/h';
  el.metricWindDir.textContent = `Direction: ${getWindDirectionName(activeWeather.windDir)}`;
  
  el.metricUv.textContent = activeWeather.uvIndex;
  el.metricUvDesc.textContent = getUvIndexDescription(activeWeather.uvIndex);
  
  el.metricPressure.textContent = activeWeather.pressure;
  el.metricPressureDesc.textContent = getPressureDescription(activeWeather.pressure);
  
  el.metricCloudiness.textContent = activeWeather.cloudCover;
  el.metricCloudDesc.textContent = `${activeWeather.cloudCover}% skies covered`;
  
  el.metricSunrise.textContent = activeWeather.sunrise;
  el.metricSunset.textContent = activeWeather.sunset;
  
  // Sun Cycle Label
  const label = document.getElementById('sun-status-label');
  label.innerHTML = `<span>Apparent: ${activeWeather.apparentTemp}°${state.tempUnit}</span>`;
  
  // 4. Render 7-day Forecast
  renderForecast(data.forecast);
  
  // 5. Update background visuals & Particle system
  // If WMO config maps to sunny, but it's night, force the night theme
  const finalTheme = (config.theme === 'sunny' && !activeWeather.isDay) ? 'night' : config.theme;
  updateWeatherVisuals(finalTheme);
  
  // 6. Motivational quote rendering
  renderMotivationalQuote(finalTheme);
  
  // Update Lucide Icons tags
  lucide.createIcons();
}

function renderForecast(forecastItems) {
  el.forecastCardsContainer.innerHTML = '';
  
  forecastItems.forEach((day, index) => {
    const dateObj = new Date(day.date);
    let dayName = dateObj.toLocaleDateString([], { weekday: 'short' });
    if (index === 0) dayName = "Today";
    
    const dayConfig = WMO_CODES[day.weatherCode] || { text: 'Unknown', icon: 'cloud' };
    const isSelected = state.selectedForecastDayIndex === index;
    
    const card = document.createElement('div');
    if (isSelected) {
      card.className = 'forecast-card active-forecast bg-sky-950/40 border-2 border-sky-500/80 rounded-2xl p-3 flex flex-col items-center justify-between text-center min-w-[90px] h-36 backdrop-blur-md cursor-pointer select-none ring-4 ring-sky-500/20';
    } else {
      card.className = 'forecast-card bg-slate-950/50 border border-slate-800/40 rounded-2xl p-3.5 flex flex-col items-center justify-between text-center min-w-[90px] h-36 backdrop-blur-md cursor-pointer select-none';
    }
    
    card.innerHTML = `
      <span class="text-xs text-slate-400 font-semibold uppercase tracking-wider">${dayName}</span>
      <div class="w-10 h-10 my-2 text-sky-400 flex items-center justify-center filter drop-shadow-[0_4px_8px_rgba(14,165,233,0.15)]">
        ${generateWeatherSVG(dayConfig.icon, 'w-8 h-8')}
      </div>
      <span class="text-[10px] text-slate-500 font-bold uppercase truncate max-w-full mb-1">${dayConfig.text}</span>
      <div class="flex items-center gap-2 text-xs font-semibold">
        <span class="text-rose-400">${day.tempMax}°</span>
        <span class="text-slate-500 text-[10px]">/</span>
        <span class="text-sky-400">${day.tempMin}°</span>
      </div>
    `;
    
    card.addEventListener('click', () => {
      if (isSelected) {
        state.selectedForecastDayIndex = null;
      } else {
        state.selectedForecastDayIndex = index;
      }
      renderWeatherData(state.currentCity, { current: state.currentWeather, forecast: state.currentForecast });
    });

    el.forecastCardsContainer.appendChild(card);
  });
}

function renderMotivationalQuote(theme) {
  const quoteList = QUOTES[theme] || QUOTES.general;
  const randomIndex = Math.floor(Math.random() * quoteList.length);
  const quote = quoteList[randomIndex];
  
  // Transition text
  el.quoteCard.style.opacity = '0';
  setTimeout(() => {
    el.quoteText.textContent = `"${quote.text}"`;
    el.quoteAuthor.textContent = `— ${quote.author}`;
    el.quoteCard.style.opacity = '1';
  }, 300);
}

// ----------------------------------------------------
// SPEECH SYNTHESIS (VOICE NARRATION)
// ----------------------------------------------------
function initSpeechSynthesis() {
  if (!state.speechSynthesisSupported) return;
  
  // Load browser voices
  const populateVoices = () => {
    const voices = window.speechSynthesis.getVoices();
    el.voiceSelect.innerHTML = '<option value="">Default System Voice</option>';
    
    // Sort and filter useful english voices or local ones
    voices.forEach(voice => {
      const option = document.createElement('option');
      option.value = voice.name;
      option.textContent = `${voice.name} (${voice.lang})`;
      
      // Auto-select standard natural voices if found
      if (voice.name.includes('Google US English') || voice.name.includes('Natural')) {
        option.selected = true;
      }
      
      el.voiceSelect.appendChild(option);
    });
  };

  populateVoices();
  if (window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = populateVoices;
  }
}

function speakWeatherReport() {
  const isForecastSelected = state.selectedForecastDayIndex !== null;
  const activeWeather = isForecastSelected
    ? state.currentForecast[state.selectedForecastDayIndex]
    : state.currentWeather;

  if (!state.speechSynthesisSupported || !activeWeather) return;
  
  // Stop existing speech
  window.speechSynthesis.cancel();
  
  const config = WMO_CODES[activeWeather.weatherCode] || { text: 'Unspecified conditions' };
  
  let dateText = "today";
  if (isForecastSelected) {
    const dateObj = new Date(activeWeather.date);
    dateText = `on ${dateObj.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}`;
  }
  
  // Assemble script
  const voiceScript = isForecastSelected
    ? `Here is the weather forecast for ${state.currentCity.name}, ${state.currentCity.country} ${dateText}. It is expected to be ${config.text} with a high of ${activeWeather.tempMax} degrees and a low of ${activeWeather.tempMin} degrees ${state.tempUnit === 'C' ? 'Celsius' : 'Fahrenheit'}. Maximum wind speed will reach ${activeWeather.windSpeed} ${state.windUnit === 'mph' ? 'miles per hour' : 'kilometers per hour'}, and relative humidity is expected at ${activeWeather.humidity} percent.`
    : `Here is the current weather update for ${state.currentCity.name}, ${state.currentCity.country}. Currently, it is ${config.text} with a temperature of ${activeWeather.temp} degrees ${state.tempUnit === 'C' ? 'Celsius' : 'Fahrenheit'}. The wind is blowing at ${activeWeather.windSpeed} ${state.windUnit === 'mph' ? 'miles per hour' : 'kilometers per hour'}, and relative humidity is at ${activeWeather.humidity} percent. Have a productive and pleasant day!`;
  
  const utterance = new SpeechSynthesisUtterance(voiceScript);
  state.speechUtterance = utterance;
  
  // Get Speech parameters
  const selectedVoiceName = el.voiceSelect.value;
  if (selectedVoiceName) {
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.name === selectedVoiceName);
    if (voice) utterance.voice = voice;
  }
  
  utterance.rate = parseFloat(el.speechRate.value);
  utterance.pitch = parseFloat(el.speechPitch.value);
  
  // Events
  utterance.onstart = () => {
    updateSpeechControlsUI('speaking');
  };
  
  utterance.onend = () => {
    updateSpeechControlsUI('stopped');
  };
  
  utterance.onerror = (e) => {
    console.error("SpeechSynthesis error:", e);
    updateSpeechControlsUI('stopped');
  };

  window.speechSynthesis.speak(utterance);
}

function updateSpeechControlsUI(status) {
  if (status === 'speaking') {
    el.voiceSpeakBtn.innerHTML = '<i data-lucide="play" class="w-4 h-4"></i>';
    el.voiceSpeakBtn.classList.add('bg-emerald-500', 'hover:bg-emerald-400');
    el.voiceSpeakBtn.classList.remove('bg-sky-500', 'hover:bg-sky-400');
    el.voicePauseBtn.disabled = false;
    el.voiceStopBtn.disabled = false;
    el.speechStatus.textContent = "Status: Speaking weather summary...";
  } else if (status === 'paused') {
    el.voiceSpeakBtn.innerHTML = '<i data-lucide="play" class="w-4 h-4"></i>';
    el.voiceSpeakBtn.classList.remove('bg-emerald-500', 'hover:bg-emerald-400');
    el.voiceSpeakBtn.classList.add('bg-sky-500', 'hover:bg-sky-400');
    el.voicePauseBtn.disabled = true;
    el.voiceStopBtn.disabled = false;
    el.speechStatus.textContent = "Status: Narration paused";
  } else if (status === 'stopped') {
    el.voiceSpeakBtn.innerHTML = '<i data-lucide="play" class="w-4 h-4"></i>';
    el.voiceSpeakBtn.classList.remove('bg-emerald-500', 'hover:bg-emerald-400');
    el.voiceSpeakBtn.classList.add('bg-sky-500', 'hover:bg-sky-400');
    el.voicePauseBtn.disabled = true;
    el.voiceStopBtn.disabled = true;
    el.speechStatus.textContent = "Status: Idle";
  }
  lucide.createIcons();
}

// ----------------------------------------------------
// SPEECH RECOGNITION (VOICE SEARCH)
// ----------------------------------------------------
function initSpeechRecognition() {
  if (!state.speechRecognitionSupported) {
    el.voiceSearchBtn.classList.add('hidden'); // hide voice search if not supported
    return;
  }
  
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  state.recognition = new SpeechRecognition();
  state.recognition.continuous = false;
  state.recognition.lang = 'en-US';
  state.recognition.interimResults = true; // Enable real-time updates as user speaks
  state.recognition.maxAlternatives = 1;
  
  state.recognition.onstart = () => {
    el.voiceInputModal.classList.add('modal-show');
    el.voiceRecognizedText.textContent = '"Listening for a city name..."';
    
    // Show visual waveform indicator
    const waveform = document.getElementById('voice-waveform');
    if (waveform) waveform.classList.remove('hidden');
  };
  
  state.recognition.onresult = (event) => {
    let interimTranscript = '';
    let finalTranscript = '';
    
    for (let i = event.resultIndex; i < event.results.length; ++i) {
      if (event.results[i].isFinal) {
        finalTranscript += event.results[i][0].transcript;
      } else {
        interimTranscript += event.results[i][0].transcript;
      }
    }
    
    const recognizedTextEl = el.voiceRecognizedText;
    
    if (finalTranscript) {
      recognizedTextEl.textContent = `"${finalTranscript}"`;
      recognizedTextEl.classList.remove('text-sky-400');
      recognizedTextEl.classList.add('text-emerald-400');
      
      // Stop listening once final result is received
      state.recognition.stop();
      
      // Clean up verbal phrases e.g. "show weather for London" or "weather in Tokyo"
      let cityQuery = finalTranscript.toLowerCase();
      cityQuery = cityQuery.replace(/weather in|weather for|show weather in|show weather for|search for|get weather in|get weather for/g, '').replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,"").trim();
      
      if (window.voiceSearchTimeout) clearTimeout(window.voiceSearchTimeout);
      window.voiceSearchTimeout = setTimeout(() => {
        el.voiceInputModal.classList.remove('modal-show');
        recognizedTextEl.classList.remove('text-emerald-400');
        recognizedTextEl.classList.add('text-sky-400');
        if (cityQuery) {
          // Format city query for presentation
          const formattedCity = cityQuery.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
          el.searchInput.value = formattedCity;
          searchCityByName(cityQuery);
        }
      }, 1200);
    } else if (interimTranscript) {
      recognizedTextEl.textContent = `"${interimTranscript}..."`;
    }
  };
  
  state.recognition.onend = () => {
    // Hide visual waveform when recognition completes/stops
    const waveform = document.getElementById('voice-waveform');
    if (waveform) waveform.classList.add('hidden');
  };
  
  state.recognition.onerror = (event) => {
    console.error("Speech recognition error:", event.error);
    const recognizedTextEl = el.voiceRecognizedText;
    
    let errorMsg = `Error: ${event.error}`;
    if (event.error === 'not-allowed') {
      errorMsg = 'Microphone access denied. Please enable permission in browser settings.';
    } else if (event.error === 'no-speech') {
      errorMsg = 'No speech detected. Please speak clearly.';
    }
    
    recognizedTextEl.textContent = errorMsg;
    recognizedTextEl.classList.remove('text-sky-400');
    recognizedTextEl.classList.add('text-rose-400');
    
    const waveform = document.getElementById('voice-waveform');
    if (waveform) waveform.classList.add('hidden');
    
    if (window.voiceSearchTimeout) clearTimeout(window.voiceSearchTimeout);
    window.voiceSearchTimeout = setTimeout(() => {
      el.voiceInputModal.classList.remove('modal-show');
      recognizedTextEl.classList.remove('text-rose-400');
      recognizedTextEl.classList.add('text-sky-400');
    }, 3000);
  };
}

function startVoiceRecognition() {
  if (!state.speechRecognitionSupported || !state.recognition) {
    showErrorToast("Compatibility Alert", "Speech recognition is not supported on this browser version.");
    return;
  }
  
  // Stop TTS if speaking
  if (state.speechSynthesisSupported) {
    window.speechSynthesis.cancel();
    updateSpeechControlsUI('stopped');
  }
  
  // Reset typography colors
  el.voiceRecognizedText.classList.remove('text-rose-400', 'text-emerald-400');
  el.voiceRecognizedText.classList.add('text-sky-400');
  
  if (window.voiceSearchTimeout) clearTimeout(window.voiceSearchTimeout);
  
  try {
    state.recognition.start();
  } catch (e) {
    console.warn("Recognition already active. Restarting...", e);
    try {
      state.recognition.stop();
      setTimeout(() => state.recognition.start(), 250);
    } catch (err) {
      console.error("Could not restart SpeechRecognition:", err);
    }
  }
}

// ----------------------------------------------------
// LOCAL STORAGE & PREFERENCES
// ----------------------------------------------------
function loadPreferences() {
  const tempUnit = localStorage.getItem('tempUnit');
  const windUnit = localStorage.getItem('windUnit');
  const autoplay = localStorage.getItem('autoplay');
  const provider = localStorage.getItem('apiProvider');
  const key = localStorage.getItem('apiKey');
  const history = localStorage.getItem('recentSearches');
  
  if (tempUnit) state.tempUnit = tempUnit;
  if (windUnit) state.windUnit = windUnit;
  if (autoplay) state.autoplayNarration = autoplay === 'true';
  if (provider) state.apiProvider = provider;
  if (key) state.apiKey = key;
  if (history) {
    try {
      state.recentSearches = JSON.parse(history);
    } catch(e) {
      state.recentSearches = [];
    }
  }
}

function savePreferences() {
  localStorage.setItem('tempUnit', state.tempUnit);
  localStorage.setItem('windUnit', state.windUnit);
  localStorage.setItem('autoplay', state.autoplayNarration);
  
  const provider = el.apiProviderSelect.value;
  const key = el.apiKeyInput.value.trim();
  
  state.apiProvider = provider;
  state.apiKey = key;
  
  localStorage.setItem('apiProvider', provider);
  localStorage.setItem('apiKey', key);
}

function updateSettingsModalUI() {
  setTempUnitSelection(state.tempUnit);
  setWindUnitSelection(state.windUnit);
  updateAutoplayToggleUI();
  
  el.apiProviderSelect.value = state.apiProvider;
  el.apiKeyInput.value = state.apiKey;
  
  if (state.apiProvider === 'openweathermap') {
    el.apiKeyInput.classList.remove('hidden');
  } else {
    el.apiKeyInput.classList.add('hidden');
  }
}

function setTempUnitSelection(unit) {
  state.tempUnit = unit;
  if (unit === 'C') {
    el.unitCelsiusBtn.className = "py-1.5 rounded-lg font-bold text-xs bg-sky-500 text-white shadow-md transition-all duration-200";
    el.unitFahrenheitBtn.className = "py-1.5 rounded-lg font-bold text-xs text-slate-400 hover:text-slate-200 transition-all duration-200";
  } else {
    el.unitFahrenheitBtn.className = "py-1.5 rounded-lg font-bold text-xs bg-sky-500 text-white shadow-md transition-all duration-200";
    el.unitCelsiusBtn.className = "py-1.5 rounded-lg font-bold text-xs text-slate-400 hover:text-slate-200 transition-all duration-200";
  }
}

function setWindUnitSelection(unit) {
  state.windUnit = unit;
  if (unit === 'kmh') {
    el.unitKmhBtn.className = "py-1.5 rounded-lg font-bold text-xs bg-sky-500 text-white shadow-md transition-all duration-200";
    el.unitMphBtn.className = "py-1.5 rounded-lg font-bold text-xs text-slate-400 hover:text-slate-200 transition-all duration-200";
  } else {
    el.unitMphBtn.className = "py-1.5 rounded-lg font-bold text-xs bg-sky-500 text-white shadow-md transition-all duration-200";
    el.unitKmhBtn.className = "py-1.5 rounded-lg font-bold text-xs text-slate-400 hover:text-slate-200 transition-all duration-200";
  }
}

function updateAutoplayToggleUI() {
  if (state.autoplayNarration) {
    el.autoplayToggleBtn.classList.remove('bg-slate-800');
    el.autoplayToggleBtn.classList.add('bg-sky-500');
    el.autoplayToggleCircle.classList.remove('translate-x-0');
    el.autoplayToggleCircle.classList.add('translate-x-5');
    el.autoplayToggleCircle.classList.replace('bg-slate-400', 'bg-white');
  } else {
    el.autoplayToggleBtn.classList.remove('bg-sky-500');
    el.autoplayToggleBtn.classList.add('bg-slate-800');
    el.autoplayToggleCircle.classList.remove('translate-x-5');
    el.autoplayToggleCircle.classList.add('translate-x-0');
    el.autoplayToggleCircle.classList.replace('bg-white', 'bg-slate-400');
  }
}

function addToRecentSearches(city) {
  // Check if already in list
  state.recentSearches = state.recentSearches.filter(
    c => c.name.toLowerCase() !== city.name.toLowerCase()
  );
  
  // Add to front
  state.recentSearches.unshift(city);
  
  // Cap at 5
  if (state.recentSearches.length > 5) {
    state.recentSearches.pop();
  }
  
  localStorage.setItem('recentSearches', JSON.stringify(state.recentSearches));
  renderRecentSearchesUI();
}

function initRecentSearchesUI() {
  renderRecentSearchesUI();
}

function renderRecentSearchesUI() {
  if (state.recentSearches.length === 0) {
    el.recentSearchesList.innerHTML = '<span class="text-slate-600 italic">No recent cities</span>';
    return;
  }
  
  el.recentSearchesList.innerHTML = '';
  state.recentSearches.forEach(city => {
    const badge = document.createElement('button');
    badge.className = 'px-3 py-1 bg-slate-900/60 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 rounded-lg text-slate-300 hover:text-sky-400 flex items-center gap-1 transition-all duration-200';
    badge.innerHTML = `
      <span>${city.name}</span>
      <span class="text-[10px] text-slate-500">${city.country}</span>
    `;
    
    badge.addEventListener('click', () => {
      performSearch(city);
    });
    
    el.recentSearchesList.appendChild(badge);
  });
}

// ----------------------------------------------------
// HELPER UTILITY FUNCTIONS
// ----------------------------------------------------
function setLoadingState(isLoading) {
  if (isLoading) {
    el.searchBtn.disabled = true;
    el.searchBtn.innerHTML = '<div class="w-4 h-4 border-2 border-sky-400 border-t-transparent rounded-full animate-spin"></div>';
  } else {
    el.searchBtn.disabled = false;
    el.searchBtn.innerHTML = '<i data-lucide="arrow-right" class="w-4 h-4"></i>';
    lucide.createIcons();
  }
}

function getFormattedDate(dateStr) {
  const options = { weekday: 'long', month: 'short', day: 'numeric' };
  const d = dateStr ? new Date(dateStr) : new Date();
  return d.toLocaleDateString([], options);
}

function getFormattedTime(timezone) {
  try {
    const options = { hour: '2-digit', minute: '2-digit', timeZone: timezone };
    return new Date().toLocaleTimeString([], options);
  } catch(e) {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}

function formatSunTime(isoStr) {
  if (!isoStr) return '--:--';
  const d = new Date(isoStr);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getWindDirectionName(degree) {
  if (degree === undefined) return '--';
  const val = Math.floor((degree / 22.5) + 0.5);
  const arr = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  return arr[(val % 16)];
}

function getHumidityDescription(humidity) {
  if (humidity < 30) return "Dry & Crisp";
  if (humidity <= 60) return "Optimal comfort";
  if (humidity <= 80) return "Sticky & Moist";
  return "Extremely Humid";
}

function getUvIndexDescription(uv) {
  if (uv <= 2) return "Low risk";
  if (uv <= 5) return "Moderate risk";
  if (uv <= 7) return "High risk (Apply SPF)";
  return "Very high (Avoid sun)";
}

function getPressureDescription(pressure) {
  if (pressure < 1010) return "Low pressure (Stormy)";
  if (pressure <= 1020) return "Normal pressure";
  return "High pressure (Clear sky)";
}

// Map OpenWeatherMap Weather IDs to WMO Code ranges
function mapOwmToWmo(owmId) {
  if (owmId >= 200 && owmId < 300) return 95; // Thunderstorm
  if (owmId >= 300 && owmId < 400) return 51; // Drizzle
  if (owmId >= 500 && owmId < 600) return 63; // Rain
  if (owmId >= 600 && owmId < 700) return 73; // Snow
  if (owmId === 701 || owmId === 741) return 45; // Fog
  if (owmId === 800) return 0; // Clear
  if (owmId === 801) return 1; // Mainly Clear
  if (owmId === 802) return 2; // Partly Cloudy
  if (owmId >= 803) return 3; // Overcast
  return 3; // default overcast
}

// ----------------------------------------------------
// CUSTOM SVG ICON GENERATOR
// ----------------------------------------------------
function generateWeatherSVG(iconName, sizeClass = 'w-20 h-20') {
  const svgs = {
    'sun': `
      <svg class="${sizeClass} text-amber-400 weather-svg-spin" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="4"/>
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
      </svg>
    `,
    'moon': `
      <svg class="${sizeClass} text-sky-200 weather-svg-animate" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>
      </svg>
    `,
    'cloud-sun': `
      <svg class="${sizeClass} text-sky-400 weather-svg-animate" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
        <path d="M12 2v2M4.93 4.93l1.41 1.41M2 12h2M6.34 17.66l-1.41 1.41"/>
        <path d="M15.42 10.42a4 4 0 0 0-5.84-5.84"/>
        <path d="M12 13H7a4 4 0 0 0-4 4 2 2 0 0 0 2 2h13a3 3 0 0 0 3-3 4 4 0 0 0-4-4h-1.6"/>
      </svg>
    `,
    'cloud': `
      <svg class="${sizeClass} text-slate-300 weather-svg-animate" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
        <path d="M17.5 19A4.5 4.5 0 0 0 22 14.5c0-2.3-1.7-4.3-4-4.5h-.6A5.5 5.5 0 0 0 7 12.8a4.5 4.5 0 0 0-3.5 4.2c0 2.2 1.8 4 4 4h10"/>
      </svg>
    `,
    'cloud-fog': `
      <svg class="${sizeClass} text-slate-400 weather-svg-animate" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
        <path d="M4 14.5c0-2.3 1.7-4.3 4-4.5h.6A5.5 5.5 0 0 1 18 12.8a4.5 4.5 0 0 1-3.5 4.2c0 2.2 1.8 4 4 4H8"/>
        <path d="M16 19H8M20 22H4"/>
      </svg>
    `,
    'cloud-drizzle': `
      <svg class="${sizeClass} text-blue-400 weather-svg-pulse" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
        <path d="M4 14.5c0-2.3 1.7-4.3 4-4.5h.6A5.5 5.5 0 0 1 18 12.8a4.5 4.5 0 0 1-3.5 4.2c0 2.2 1.8 4 4 4H8"/>
        <path d="M8 19v1M12 20v1M16 19v1"/>
      </svg>
    `,
    'cloud-rain': `
      <svg class="${sizeClass} text-blue-400 weather-svg-pulse" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
        <path d="M4 14.5c0-2.3 1.7-4.3 4-4.5h.6A5.5 5.5 0 0 1 18 12.8a4.5 4.5 0 0 1-3.5 4.2c0 2.2 1.8 4 4 4H8"/>
        <path d="M8 19v2M12 20v2M16 19v2"/>
      </svg>
    `,
    'cloud-rain-wind': `
      <svg class="${sizeClass} text-blue-400 weather-svg-pulse" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
        <path d="M4 14.5c0-2.3 1.7-4.3 4-4.5h.6A5.5 5.5 0 0 1 18 12.8a4.5 4.5 0 0 1-3.5 4.2c0 2.2 1.8 4 4 4H8"/>
        <path d="m9.2 19-1.2 2M13.2 20l-1.2 2M17.2 19l-1.2 2"/>
      </svg>
    `,
    'cloud-snow': `
      <svg class="${sizeClass} text-sky-200 weather-svg-pulse" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
        <path d="M4 14.5c0-2.3 1.7-4.3 4-4.5h.6A5.5 5.5 0 0 1 18 12.8a4.5 4.5 0 0 1-3.5 4.2c0 2.2 1.8 4 4 4H8"/>
        <circle cx="8" cy="20" r="1" fill="currentColor"/>
        <circle cx="12" cy="21" r="1" fill="currentColor"/>
        <circle cx="16" cy="20" r="1" fill="currentColor"/>
      </svg>
    `,
    'snowflake': `
      <svg class="${sizeClass} text-sky-200 weather-svg-spin" style="animation-duration:15s;" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
        <path d="M2 12h20M12 2v20M20 4 4 20M4 4l16 16"/>
      </svg>
    `,
    'cloud-lightning': `
      <svg class="${sizeClass} text-indigo-400 weather-svg-pulse" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
        <path d="M19 16.9A5 5 0 0 0 18 7h-1.26a8 8 0 1 0-11.62 8.58"/>
        <path d="m13 11-4 6h6l-4 6"/>
      </svg>
    `
  };
  
  return svgs[iconName] || svgs['cloud'];
}

// ----------------------------------------------------
// TOAST & ERROR NOTIFICATIONS MODULE
// ----------------------------------------------------
function showErrorToast(title, message) {
  el.errorTitle.textContent = title;
  el.errorMessage.textContent = message;
  
  // Slide toast in
  el.errorToast.classList.remove('translate-y-24', 'opacity-0');
  el.errorToast.classList.add('translate-y-0', 'opacity-100', 'pointer-events-auto');
  
  // Auto-hide after 5.5 seconds
  if (window.toastTimeout) clearTimeout(window.toastTimeout);
  window.toastTimeout = setTimeout(() => {
    hideErrorToast();
  }, 5500);
}

function hideErrorToast() {
  el.errorToast.classList.remove('translate-y-0', 'opacity-100', 'pointer-events-auto');
  el.errorToast.classList.add('translate-y-24', 'opacity-0');
  el.errorToast.classList.remove('pointer-events-auto');
}
