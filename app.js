const locations = [
  { name: "Lahore", lat: 31.5204, lon: 74.3587 },
  { name: "Islamabad", lat: 33.6844, lon: 73.0479 },
  { name: "Murree", lat: 33.9069, lon: 73.3903 }
];

const state = { weather: {}, markers: {} };
const map = L.map("map", { zoomControl: true }).setView([32.7, 73.6], 7);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);

function temperatureColor(temperature) {
  if (temperature < 20) return "#377ed5";
  if (temperature > 30) return "#d95a45";
  return "#f2ad34";
}

function markerIcon(color) {
  return L.divIcon({
    className: "weather-marker",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -18],
    html: ""
  });
}

function setMarkerColor(marker, color) {
  const element = marker.getElement();
  if (element) element.style.backgroundColor = color;
}

function weatherPopup(location, weather) {
  return `
    <h3 class="popup-title">${location.name}</h3>
    <div class="popup-grid">
      <div class="popup-temp">${Math.round(weather.temperature)}°C</div>
      <div><span class="popup-label">Humidity</span><br><strong>${weather.humidity}%</strong></div>
      <div><span class="popup-label">Wind</span><br><strong>${weather.windSpeed} km/h</strong></div>
    </div>
  `;
}

function renderLocationCards() {
  const list = document.getElementById("locationList");
  list.innerHTML = "";

  locations.forEach((location) => {
    const weather = state.weather[location.name];
    if (!weather) return;

    const card = document.createElement("article");
    card.className = "location-card";
    card.dataset.location = location.name;
    card.innerHTML = `
      <div class="location-card-header">
        <div class="location-name">
          <i style="background:${temperatureColor(weather.temperature)}"></i>
          ${location.name}
        </div>
        <div class="location-temp">${Math.round(weather.temperature)}°C</div>
      </div>
      <div class="location-details">
        <span title="Relative humidity">
          <svg viewBox="0 0 24 24"><path d="M12 3S7 9 7 13a5 5 0 0 0 10 0c0-4-5-10-5-10Z"/></svg>
          ${weather.humidity}%
        </span>
        <span title="Wind speed">
          <svg viewBox="0 0 24 24"><path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/></svg>
          ${weather.windSpeed} km/h
        </span>
      </div>
    `;
    card.addEventListener("click", () => focusLocation(location));
    list.appendChild(card);
  });
}

function focusLocation(location) {
  document.querySelectorAll(".location-card").forEach((card) => {
    card.classList.toggle("active", card.dataset.location === location.name);
  });
  map.flyTo([location.lat, location.lon], 10, { duration: 0.8 });
  state.markers[location.name].openPopup();
}

async function fetchWeather(location) {
  const params = new URLSearchParams({
    latitude: location.lat,
    longitude: location.lon,
    current: "temperature_2m,relative_humidity_2m,wind_speed_10m",
    timezone: "auto"
  });
  const url = `https://api.open-meteo.com/v1/forecast?${params}`;

  const response = await fetch(url);
  if (!response.ok) throw new Error(`Weather request failed (${response.status})`);
  const data = await response.json();

  return {
    temperature: data.current.temperature_2m,
    humidity: data.current.relative_humidity_2m,
    windSpeed: Math.round(data.current.wind_speed_10m),
    requestUrl: url
  };
}

async function loadWeather() {
  const status = document.getElementById("status");
  const refreshButton = document.getElementById("refreshButton");
  status.textContent = "Loading weather data...";
  status.classList.remove("hidden");
  refreshButton.disabled = true;

  try {
    const results = await Promise.all(locations.map(fetchWeather));

    results.forEach((weather, index) => {
      const location = locations[index];
      state.weather[location.name] = weather;
      const color = temperatureColor(weather.temperature);

      if (state.markers[location.name]) {
        state.markers[location.name].setIcon(markerIcon(color));
        setMarkerColor(state.markers[location.name], color);
        state.markers[location.name].setPopupContent(weatherPopup(location, weather));
      } else {
        const marker = L.marker([location.lat, location.lon], { icon: markerIcon(color) })
          .addTo(map)
          .bindPopup(weatherPopup(location, weather));
        state.markers[location.name] = marker;
        marker.on("add", () => setMarkerColor(marker, color));
        setMarkerColor(marker, color);
      }
    });

    renderLocationCards();
    document.getElementById("locationCount").textContent = locations.length;
    document.getElementById("updatedTime").textContent =
      `Last updated: ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;

    status.textContent = "Weather data updated";
    window.setTimeout(() => status.classList.add("hidden"), 1800);
  } catch (error) {
    console.error(error);
    status.textContent = "Could not load weather data. Please refresh.";
  } finally {
    refreshButton.disabled = false;
  }
}

document.getElementById("refreshButton").addEventListener("click", loadWeather);
loadWeather();
