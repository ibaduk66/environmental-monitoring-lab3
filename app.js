const locations = [
  { name: "Lahore", lat: 31.5204, lon: 74.3587 },
  { name: "Islamabad", lat: 33.6844, lon: 73.0479 },
  { name: "Murree", lat: 33.9069, lon: 73.3903 }
];

const state = { weather: {}, markers: {} };
const markerSource = new ol.source.Vector();
const markerLayer = new ol.layer.Vector({ source: markerSource });
const map = new ol.Map({
  target: "map",
  layers: [
    new ol.layer.Tile({ source: new ol.source.OSM() }),
    markerLayer
  ],
  view: new ol.View({
    center: ol.proj.fromLonLat([73.6, 32.7]),
    zoom: 7
  })
});

const popupElement = document.getElementById("popup");
const popupContent = document.getElementById("popupContent");
const popupOverlay = new ol.Overlay({
  element: popupElement,
  autoPan: { animation: { duration: 250 } },
  offset: [0, -14],
  positioning: "bottom-center"
});
map.addOverlay(popupOverlay);

document.getElementById("popupCloser").addEventListener("click", () => {
  popupOverlay.setPosition(undefined);
});

function temperatureColor(temperature) {
  if (temperature < 20) return "#377ed5";
  if (temperature > 30) return "#d95a45";
  return "#f2ad34";
}

function markerStyle(color) {
  return new ol.style.Style({
    image: new ol.style.Circle({
      radius: 12,
      fill: new ol.style.Fill({ color }),
      stroke: new ol.style.Stroke({ color: "#ffffff", width: 3 })
    })
  });
}

function showWeatherPopup(location) {
  const weather = state.weather[location.name];
  popupContent.innerHTML = `
    <h3 class="popup-title">${location.name}</h3>
    <div class="popup-grid">
      <div class="popup-temp">${Math.round(weather.temperature)}°C</div>
      <div><span class="popup-label">Humidity</span><br><strong>${weather.humidity}%</strong></div>
      <div><span class="popup-label">Wind</span><br><strong>${weather.windSpeed} km/h</strong></div>
    </div>
  `;
  popupOverlay.setPosition(ol.proj.fromLonLat([location.lon, location.lat]));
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
  map.getView().animate({
    center: ol.proj.fromLonLat([location.lon, location.lat]),
    zoom: 10,
    duration: 800
  });
  showWeatherPopup(location);
}

map.on("singleclick", (event) => {
  const feature = map.forEachFeatureAtPixel(event.pixel, (item) => item);
  const locationName = feature?.get("locationName");
  const location = locations.find((item) => item.name === locationName);

  if (location) {
    focusLocation(location);
  } else {
    popupOverlay.setPosition(undefined);
  }
});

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
        state.markers[location.name].setStyle(markerStyle(color));
      } else {
        const marker = new ol.Feature({
          geometry: new ol.geom.Point(ol.proj.fromLonLat([location.lon, location.lat])),
          locationName: location.name
        });
        marker.setStyle(markerStyle(color));
        markerSource.addFeature(marker);
        state.markers[location.name] = marker;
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
