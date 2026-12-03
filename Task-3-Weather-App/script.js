const API_KEY = "336f2b8449d6f3f4eb582dc641e7dc6c";
const BASE_URL = "https://api.openweathermap.org/data/2.5";
const WEATHER_TILE_URL = "https://tile.openweathermap.org/map";

/* ========================================
   HTML ELEMENTS
======================================== */

const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const message = document.getElementById("message");

const cityName = document.getElementById("cityName");
const dateElement = document.getElementById("date");
const temperature = document.getElementById("temperature");
const weatherIcon = document.getElementById("weatherIcon");
const weatherDescription = document.getElementById("weatherDescription");

const feelsLike = document.getElementById("feelsLike");
const humidity = document.getElementById("humidity");
const windSpeed = document.getElementById("windSpeed");
const pressure = document.getElementById("pressure");

const forecastContainer = document.getElementById("forecastContainer");

const themeToggle = document.getElementById("themeToggle");
const timeToggle = document.getElementById("timeToggle");

const mapCityName = document.getElementById("mapCityName");
const mapMessage = document.getElementById("mapMessage");
const mapLegend = document.getElementById("mapLegend");
const legendText = document.getElementById("legendText");

const layerButtons = document.querySelectorAll(".map-layer-btn");

/* ========================================
   APPLICATION STATE
======================================== */

let savedTheme =
    localStorage.getItem("weatherScopeTheme") || "dark";

let is24Hour =
    localStorage.getItem("weatherScopeTime") === "true";

let lastWeatherData = null;

/* ========================================
   MAP VARIABLES
======================================== */

let weatherMap = null;
let baseLayer = null;
let cityMarker = null;
let weatherLayer = null;

const mapLayers = {
    base: {
        label: "Normal map view",
        message: "Showing the normal map."
    },

    clouds: {
        endpoint: "clouds_new",
        label: "Cloud coverage",
        message: "Showing cloud coverage. Transparent areas have little or no cloud data."
    },

    rain: {
        endpoint: "precipitation_new",
        label: "Rainfall and precipitation",
        message: "Showing precipitation intensity. Transparent areas may have no detected precipitation."
    }
};

/* ========================================
   THEME
======================================== */

function applyTheme(theme) {
    const isLight = theme === "light";

    document.body.classList.toggle("light-mode", isLight);

    themeToggle.textContent = isLight
        ? "🌙 Dark Mode"
        : "☀️ Light Mode";

    savedTheme = theme;

    localStorage.setItem("weatherScopeTheme", theme);

    updateMapTheme();

    if (weatherMap) {
        setTimeout(() => {
            weatherMap.invalidateSize(true);
        }, 250);
    }
}

themeToggle.addEventListener("click", () => {
    const newTheme =
        document.body.classList.contains("light-mode")
            ? "dark"
            : "light";

    applyTheme(newTheme);
});

/* ========================================
   12-HOUR / 24-HOUR CLOCK
======================================== */

function updateTimeToggle() {
    timeToggle.textContent = is24Hour
        ? "Switch to 12-hour"
        : "Switch to 24-hour";
}

function getCurrentDateTime() {
    const now = new Date();

    return new Intl.DateTimeFormat("en-IN", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: is24Hour ? "h23" : "h12"
    }).format(now);
}

function updateClock() {
    if (lastWeatherData) {
        dateElement.textContent = getCurrentDateTime();
    }
}

timeToggle.addEventListener("click", () => {
    is24Hour = !is24Hour;

    localStorage.setItem(
        "weatherScopeTime",
        String(is24Hour)
    );

    updateTimeToggle();
    updateClock();
});

setInterval(updateClock, 60000);

/* ========================================
   INITIALIZE MAP
======================================== */

function initializeMap() {
    if (typeof L === "undefined") {
        mapMessage.textContent =
            "Map library could not load. Check your internet connection.";
        return;
    }

    weatherMap = L.map("weatherMap", {
        zoomControl: true,
        scrollWheelZoom: true
    }).setView([20, 0], 3);

    updateMapTheme();

    setTimeout(() => {
        weatherMap.invalidateSize(true);
    }, 500);

    window.addEventListener("resize", () => {
        weatherMap.invalidateSize(true);
    });
}

/* ========================================
   BASE MAP THEME
======================================== */

function updateMapTheme() {
    if (!weatherMap) return;

    // Keep the map clearly visible in BOTH themes.
    // Use a light OpenStreetMap background even in dark mode.

    if (baseLayer) {
        weatherMap.removeLayer(baseLayer);
    }

    baseLayer = L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            attribution: "&copy; OpenStreetMap contributors",
            subdomains: "abc",
            maxZoom: 19,
            opacity: 1
        }
    );

    baseLayer.addTo(weatherMap);
    baseLayer.setZIndex(1);

    if (weatherLayer) {
        weatherLayer.setZIndex(2);
    }
}

/* ========================================
   UPDATE CITY MARKER
======================================== */

function updateMap(latitude, longitude, city, country) {
    if (!weatherMap) return;

    const location = [latitude, longitude];

    weatherMap.flyTo(location, 7, {
        animate: true,
        duration: 1.3
    });

    if (cityMarker) {
        weatherMap.removeLayer(cityMarker);
    }

    cityMarker = L.marker(location).addTo(weatherMap);

    const safeCity = escapeHTML(city);
    const safeCountry = escapeHTML(country);

    cityMarker.bindPopup(
        `<strong>${safeCity}, ${safeCountry}</strong><br>Selected weather location`
    );

    mapCityName.textContent = `${city}, ${country}`;

    setTimeout(() => {
        weatherMap.invalidateSize(true);
    }, 300);
}

/* ========================================
   HTML SAFETY
======================================== */

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

/* ========================================
   WEATHER MAP LAYER SELECTION
======================================== */

function selectMapLayer(layerName) {
    if (!weatherMap) {
        mapMessage.textContent = "Map is not ready yet.";
        return;
    }

    const selected = mapLayers[layerName];

    if (!selected) return;

    // Remove previous weather overlay.
    if (weatherLayer) {
        weatherMap.removeLayer(weatherLayer);
        weatherLayer = null;
    }

    // Update selected button.
    layerButtons.forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.layer === layerName
        );
    });

    // Normal map needs no overlay.
    if (layerName === "base") {
        mapMessage.textContent = selected.message;
        legendText.textContent = selected.label;

        mapLegend.querySelector(".legend-dot").className =
            "legend-dot normal-dot";

        return;
    }

    if (
        !API_KEY ||
        API_KEY === "PASTE_YOUR_EXISTING_API_KEY_HERE"
    ) {
        mapMessage.textContent =
            "Add your existing OpenWeatherMap API key in script.js.";
        return;
    }

    const tileURL =
        `${WEATHER_TILE_URL}/${selected.endpoint}/{z}/{x}/{y}.png?appid=${encodeURIComponent(API_KEY)}`;

    weatherLayer = L.tileLayer(tileURL, {
        opacity: 0.8,
        maxZoom: 19,
        zIndex: 2,
        attribution: "&copy; OpenWeatherMap",
        crossOrigin: true
    });

    let tileLoaded = false;
    let tileFailed = false;

    weatherLayer.on("tileload", () => {
        tileLoaded = true;

        if (!tileFailed) {
            mapMessage.textContent = selected.message;
        }
    });

    weatherLayer.on("tileerror", () => {
        if (tileLoaded) return;

        tileFailed = true;

        mapMessage.textContent =
            "Weather tiles could not load. Check your API key, browser console and network connection.";
    });

    weatherLayer.addTo(weatherMap);
    weatherLayer.setZIndex(2);

    legendText.textContent = selected.label;

    mapLegend.querySelector(".legend-dot").className =
        layerName === "clouds"
            ? "legend-dot cloud-dot"
            : "legend-dot rain-dot";

    mapMessage.textContent = "Loading weather overlay...";

    setTimeout(() => {
        if (!tileLoaded && !tileFailed) {
            mapMessage.textContent =
                "Loading weather tiles. Transparent areas can indicate no cloud or precipitation data.";
        }
    }, 2500);
}

layerButtons.forEach(button => {
    button.addEventListener("click", () => {
        selectMapLayer(button.dataset.layer);
    });
});

/* ========================================
   SEARCH EVENTS
======================================== */

searchBtn.addEventListener("click", searchWeather);

cityInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        searchWeather();
    }
});

/* ========================================
   SEARCH WEATHER
======================================== */

async function searchWeather() {
    const city = cityInput.value.trim();

    if (!city) {
        showMessage("Please enter a city name.");
        return;
    }

    if (
        !API_KEY ||
        API_KEY === "PASTE_YOUR_EXISTING_API_KEY_HERE"
    ) {
        showMessage("Please add your existing API key in script.js.");
        return;
    }

    setLoading(true);
    showMessage("");

    try {
        const currentURL =
            `${BASE_URL}/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;

        const forecastURL =
            `${BASE_URL}/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;

        const [currentResponse, forecastResponse] =
            await Promise.all([
                fetch(currentURL),
                fetch(forecastURL)
            ]);

        if (!currentResponse.ok) {
            await handleAPIError(currentResponse);
        }

        if (!forecastResponse.ok) {
            await handleAPIError(forecastResponse);
        }

        const currentData = await currentResponse.json();
        const forecastData = await forecastResponse.json();

        lastWeatherData = currentData;

        displayCurrentWeather(currentData);
        displayForecast(forecastData);

        updateWeatherBackground(currentData.weather[0].main);

        updateMap(
            currentData.coord.lat,
            currentData.coord.lon,
            currentData.name,
            currentData.sys.country
        );

        showMessage("");

    } catch (error) {
        console.error("Weather search error:", error);
        showMessage(error.message || "Unable to fetch weather information.");
    } finally {
        setLoading(false);
    }
}

/* ========================================
   API ERROR HANDLING
======================================== */

async function handleAPIError(response) {
    if (response.status === 404) {
        throw new Error("City not found. Please check the spelling.");
    }

    if (response.status === 401) {
        throw new Error("Invalid API key. Please check your API key.");
    }

    if (response.status === 429) {
        throw new Error("API request limit reached. Try again later.");
    }

    let details = "";

    try {
        const data = await response.json();
        details = data.message || "";
    } catch (error) {
        // Keep the default error message.
    }

    throw new Error(
        details
            ? `Weather API error: ${details}`
            : "Unable to retrieve weather information."
    );
}

/* ========================================
   DISPLAY CURRENT WEATHER
======================================== */

function displayCurrentWeather(data) {
    cityName.textContent =
        `${data.name}, ${data.sys.country}`;

    updateClock();

    temperature.textContent =
        `${Math.round(data.main.temp)}°C`;

    weatherDescription.textContent =
        data.weather[0].description;

    weatherIcon.src =
        `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`;

    weatherIcon.alt = data.weather[0].description;
    weatherIcon.style.visibility = "visible";

    feelsLike.textContent =
        `${Math.round(data.main.feels_like)}°C`;

    humidity.textContent =
        `${data.main.humidity}%`;

    windSpeed.textContent =
        `${(data.wind.speed * 3.6).toFixed(1)} km/h`;

    pressure.textContent =
        `${data.main.pressure} hPa`;
}

/* ========================================
   FIVE-DAY FORECAST
======================================== */

function displayForecast(data) {
    forecastContainer.innerHTML = "";

    const dailyForecast = {};

    data.list.forEach(item => {
        const date = item.dt_txt.split(" ")[0];

        if (!dailyForecast[date]) {
            dailyForecast[date] = item;
        }

        if (item.dt_txt.includes("12:00:00")) {
            dailyForecast[date] = item;
        }
    });

    const forecastDays =
        Object.values(dailyForecast).slice(0, 5);

    forecastDays.forEach(item => {
        const dayName = new Date(item.dt * 1000)
            .toLocaleDateString("en-IN", {
                weekday: "short"
            });

        const description = item.weather[0].description;

        const card = document.createElement("div");
        card.className = "forecast-card";

        const day = document.createElement("h3");
        day.textContent = dayName;

        const image = document.createElement("img");
        image.src =
            `https://openweathermap.org/img/wn/${item.weather[0].icon}@2x.png`;
        image.alt = description;

        const temp = document.createElement("p");
        temp.className = "forecast-temp";
        temp.textContent = `${Math.round(item.main.temp)}°C`;

        const desc = document.createElement("p");
        desc.className = "forecast-description";
        desc.textContent = description;

        card.append(day, image, temp, desc);

        forecastContainer.appendChild(card);
    });
}

/* ========================================
   DYNAMIC WEATHER BACKGROUND
======================================== */

function updateWeatherBackground(condition) {
    document.body.classList.remove(
        "weather-sunny",
        "weather-cloudy",
        "weather-rainy",
        "weather-snowy"
    );

    const weather = condition.toLowerCase();

    if (weather.includes("clear")) {
        document.body.classList.add("weather-sunny");
    } else if (weather.includes("cloud")) {
        document.body.classList.add("weather-cloudy");
    } else if (
        weather.includes("rain") ||
        weather.includes("drizzle") ||
        weather.includes("thunder")
    ) {
        document.body.classList.add("weather-rainy");
    } else if (weather.includes("snow")) {
        document.body.classList.add("weather-snowy");
    }
}

/* ========================================
   LOADING AND MESSAGES
======================================== */

function setLoading(isLoading) {
    searchBtn.disabled = isLoading;

    searchBtn.textContent = isLoading
        ? "Loading..."
        : "Search →";
}

function showMessage(text) {
    message.textContent = text;
}

/* ========================================
   START APPLICATION
======================================== */

applyTheme(savedTheme);
updateTimeToggle();
initializeMap();


