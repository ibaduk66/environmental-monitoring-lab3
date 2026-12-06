# Environmental Monitoring Web GIS

Mini environmental monitoring web application for Assignment No. 3.

**Student:** IBAD ULLAH KHAN  
**Registration No.:** FA23-BRG-029  
**Repository:** https://github.com/ibaduk66/environmental-monitoring-lab3

## Application Preview

![Environmental Monitoring Web GIS screenshot](application-screenshot.png)

## Features

- Interactive OpenLayers map with OpenStreetMap tiles
- Live weather data from the Open-Meteo API
- Lahore, Islamabad, and Murree monitoring locations
- Temperature-based colored markers
- Temperature, humidity, and wind-speed popups
- Location cards and manual refresh control
- Responsive browser interface

## Files

- `index.html` - application structure
- `styles.css` - dashboard and responsive styling
- `app.js` - API requests and map logic
- `application-screenshot.png` - completed application screenshot

## Run Locally

From this folder, start a local web server:

```bash
python -m http.server 5500
```

Then open `http://localhost:5500` in a browser.

## API

The application uses the Open-Meteo forecast endpoint:

```text
https://api.open-meteo.com/v1/forecast?latitude=31.5204&longitude=74.3587&current=temperature_2m,relative_humidity_2m,wind_speed_10m&timezone=auto
```
