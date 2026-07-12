/* ==========================================================================
   MAUSAM WEATHER DASHBOARD - SCRIPT ENGINE
   Features: Local Climate Simulation, Physics Overlays, Math Widgets, Exporter
   ========================================================================== */

(function () {
  'use strict';

  // Global error logger for diagnostic visual overlay on user browser
  window.addEventListener('error', (event) => {
    showVisualError("Runtime Error: " + event.message + " at " + event.filename + ":" + event.lineno);
  });
  window.addEventListener('unhandledrejection', (event) => {
    showVisualError("Promise Rejection: " + event.reason);
  });
  function showVisualError(msg) {
    let box = document.getElementById('mausam-debug-box');
    if (!box) {
      box = document.createElement('div');
      box.id = 'mausam-debug-box';
      box.style.position = 'fixed';
      box.style.bottom = '15px';
      box.style.left = '15px';
      box.style.background = 'rgba(239, 68, 68, 0.95)';
      box.style.color = '#fff';
      box.style.padding = '12px 18px';
      box.style.borderRadius = '8px';
      box.style.fontFamily = 'monospace';
      box.style.fontSize = '12px';
      box.style.zIndex = '999999';
      box.style.maxWidth = '400px';
      box.style.boxShadow = '0 8px 32px rgba(0,0,0,0.3)';
      box.style.border = '1px solid rgba(255,255,255,0.2)';
      document.body.appendChild(box);
    }
    box.innerHTML += `<div>• ${msg}</div>`;
  }

  /* --------------------------------------------------------------------------
     1. City Climatic Profiles & Configuration
     -------------------------------------------------------------------------- */
  const CITIES = {
    Delhi: {
      name: "Delhi",
      region: "NCR",
      baseTemp: 35.5, // July hot monsoon transition
      baseHum: 76,
      basePres: 1000,
      baseWind: 14,
      baseWindDir: 110, // ESE
      baseVis: 3.5,
      baseCloud: 65,
      baseAqi: 155, // Dust & particulate accumulation
      baseUv: 8,
      weatherCondition: "hazy",
      customAlerts: [
        { id: "del-aqi", type: "air quality emergency", severity: "severe", text: "AQI exceeds 150. Heavy dust particles suspended. Sensitive groups should wear N95 masks." },
        { id: "del-heat", type: "heatwave watch", severity: "warning", text: "Extreme heat index values expected during afternoon hours." }
      ]
    },
    Mumbai: {
      name: "Mumbai",
      region: "Maharashtra",
      baseTemp: 28.5, // Intense coastal monsoon
      baseHum: 92,
      basePres: 1002,
      baseWind: 26,
      baseWindDir: 240, // WSW (Monsoon flow)
      baseVis: 4.0,
      baseCloud: 95,
      baseAqi: 42, // Clean air washed by rains
      baseUv: 4,
      weatherCondition: "rainy",
      customAlerts: [
        { id: "mum-rain", type: "flood advisory", severity: "severe", text: "IMD predicts heavy to very heavy rainfall. High tide alert. Avoid coastal and waterlogged areas." }
      ]
    },
    Bengaluru: {
      name: "Bengaluru",
      region: "Karnataka",
      baseTemp: 24.5, // Mild high-altitude plateau
      baseHum: 74,
      basePres: 1013,
      baseWind: 18,
      baseWindDir: 260, // W
      baseVis: 8.0,
      baseCloud: 82,
      baseAqi: 35,
      baseUv: 6,
      weatherCondition: "cloudy",
      customAlerts: []
    },
    Kolkata: {
      name: "Kolkata",
      region: "West Bengal",
      baseTemp: 30.5, // Hot & muggy Gangetic delta
      baseHum: 88,
      basePres: 1001,
      baseWind: 16,
      baseWindDir: 180, // S
      baseVis: 4.8,
      baseCloud: 88,
      baseAqi: 75,
      baseUv: 7,
      weatherCondition: "rainy",
      customAlerts: [
        { id: "kol-thunder", type: "thunderstorm warning", severity: "warning", text: "Slight chance of kalbaishakhi-style thunderstorms with lightning later today." }
      ]
    },
    Chennai: {
      name: "Chennai",
      region: "Tamil Nadu",
      baseTemp: 34.5, // Coromandel coast dry phase (gets rain in Oct-Dec)
      baseHum: 66,
      basePres: 1005,
      baseWind: 15,
      baseWindDir: 140, // SE
      baseVis: 7.0,
      baseCloud: 45,
      baseAqi: 82,
      baseUv: 9,
      weatherCondition: "clear",
      customAlerts: []
    },
    Jaipur: {
      name: "Jaipur",
      region: "Rajasthan",
      baseTemp: 37.0, // Semi-arid desert border
      baseHum: 48,
      basePres: 997,
      baseWind: 21,
      baseWindDir: 270, // W
      baseVis: 2.8,
      baseCloud: 28,
      baseAqi: 175, // Particulate dust
      baseUv: 9,
      weatherCondition: "hazy",
      customAlerts: [
        { id: "jai-dust", type: "dust storm watch", severity: "warning", text: "Gusty dry winds likely to trigger localized dust suspension." }
      ]
    },
    Srinagar: {
      name: "Srinagar",
      region: "Jammu & Kashmir",
      baseTemp: 21.0, // Alpine valley
      baseHum: 60,
      basePres: 1016,
      baseWind: 8,
      baseWindDir: 30, // NNE
      baseVis: 10.0,
      baseCloud: 35,
      baseAqi: 30,
      baseUv: 5,
      weatherCondition: "clear",
      customAlerts: []
    },
    Guwahati: {
      name: "Guwahati",
      region: "Assam",
      baseTemp: 29.0, // Humid Brahmaputra valley
      baseHum: 90,
      basePres: 1004,
      baseWind: 10,
      baseWindDir: 190, // S
      baseVis: 4.5,
      baseCloud: 90,
      baseAqi: 52,
      baseUv: 5,
      weatherCondition: "rainy",
      customAlerts: [
        { id: "guw-flood", type: "flood watch", severity: "warning", text: "Brahmaputra river levels rising. Inundation warning in low-lying suburban sections." }
      ]
    },
    Pune: {
      name: "Pune",
      region: "Maharashtra",
      baseTemp: 25.8, // Rain-shadow plateaus, pleasant
      baseHum: 80,
      basePres: 1011,
      baseWind: 22,
      baseWindDir: 250, // W
      baseVis: 6.5,
      baseCloud: 80,
      baseAqi: 45,
      baseUv: 6,
      weatherCondition: "cloudy",
      customAlerts: []
    },
    Indore: {
      name: "Indore",
      region: "Madhya Pradesh",
      baseTemp: 28.0, // Malwa plateau
      baseHum: 78,
      basePres: 1008,
      baseWind: 16,
      baseWindDir: 260,
      baseVis: 5.5,
      baseCloud: 72,
      baseAqi: 62,
      baseUv: 7,
      weatherCondition: "cloudy",
      customAlerts: []
    },
    Hyderabad: {
      name: "Hyderabad",
      region: "Telangana",
      baseTemp: 29.5, // Deccan plateau
      baseHum: 70,
      basePres: 1009,
      baseWind: 20,
      baseWindDir: 270,
      baseVis: 7.0,
      baseCloud: 68,
      baseAqi: 58,
      baseUv: 8,
      weatherCondition: "cloudy",
      customAlerts: []
    },
    Ahmedabad: {
      name: "Ahmedabad",
      region: "Gujarat",
      baseTemp: 33.5, // Sabarmati plains
      baseHum: 72,
      basePres: 1003,
      baseWind: 18,
      baseWindDir: 240,
      baseVis: 5.0,
      baseCloud: 60,
      baseAqi: 88,
      baseUv: 9,
      weatherCondition: "cloudy",
      customAlerts: []
    },
    Kochi: {
      name: "Kochi",
      region: "Kerala",
      baseTemp: 26.8, // Malabar coast, heavy tropical rain
      baseHum: 92,
      basePres: 1010,
      baseWind: 24,
      baseWindDir: 230,
      baseVis: 3.8,
      baseCloud: 95,
      baseAqi: 26,
      baseUv: 4,
      weatherCondition: "rainy",
      customAlerts: [
        { id: "koc-surge", type: "monsoon surge warning", severity: "warning", text: "Rough sea conditions. Fishermen advised not to venture into deep sea regions." }
      ]
    }
  };

  /* --------------------------------------------------------------------------
     2. App State
     -------------------------------------------------------------------------- */
  let state = {
    currentCity: "Mumbai",
    unit: "C", // 'C' or 'F'
    theme: "auto", // 'light', 'dark', or 'auto'
    animationIntensity: "high", // 'high', 'medium', 'low'
    alertsEnabled: true,
    
    // Core Weather Values (Instantiated from profile, fluctuated over time)
    temp: 28.5,
    humidity: 92,
    pressure: 1002,
    pressureTrend: "falling", // "rising" or "falling"
    windSpeed: 26,
    windGust: 34,
    windDir: 240,
    visibility: 4.0,
    cloudCover: 95,
    aqi: 42,
    uv: 4,
    weatherCondition: "rainy", // "clear", "cloudy", "rainy", "hazy"
    feelsLike: 33.5,
    comfortIndex: "Muggy",
    precipitation: 12,

    // Active Alert indexes & dismissed alerts tracking
    dismissedAlertIds: new Set(),
    activeAlertIndex: 0,
    alertsTimer: null,
    
    // Last updated timestamp
    lastUpdated: new Date()
  };

  /* --------------------------------------------------------------------------
     3. Initialization & LocalStorage Parsing
     -------------------------------------------------------------------------- */
  window.addEventListener('DOMContentLoaded', () => {
    try {
      loadSettings();
      initUI();
      loadCityData(state.currentCity);
    } catch (e) {
      console.error("Mausam Load Error: ", e);
    }
    
    // Trigger Skeleton removal simulation
    setTimeout(() => {
      try {
        document.body.classList.add('content-loaded');
        document.querySelectorAll('.skeleton, .skeleton-text, .skeleton-badge').forEach(el => {
          el.classList.remove('skeleton', 'skeleton-text', 'skeleton-badge');
        });
        startSimulationEngine();
      } catch (e) {
        console.error("Mausam Engine Start Error: ", e);
      }
    }, 1200);
  });

  function loadSettings() {
    state.unit = localStorage.getItem('mausam_unit') || "C";
    state.theme = localStorage.getItem('mausam_theme') || "auto";
    state.animationIntensity = localStorage.getItem('mausam_anim') || "high";
    state.alertsEnabled = localStorage.getItem('mausam_alerts') !== "false";
    state.currentCity = localStorage.getItem('mausam_city') || "Mumbai";

    // Bind checkboxes & selects inside DOM
    updateUnitToggleUI();
    document.getElementById('citySelector').value = state.currentCity;
    document.getElementById('modalUnitSelect').value = state.unit;
    document.getElementById('animationIntensitySelect').value = state.animationIntensity;
    document.getElementById('alertNotificationsCheckbox').checked = state.alertsEnabled;

    updateThemeMode(state.theme);
  }

  function updateUnitToggleUI() {
    const buttons = document.querySelectorAll('#unitToggleContainer button');
    buttons.forEach(btn => {
      if (btn.getAttribute('data-unit') === state.unit) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  function saveSettings() {
    localStorage.setItem('mausam_unit', state.unit);
    localStorage.setItem('mausam_theme', state.theme);
    localStorage.setItem('mausam_anim', state.animationIntensity);
    localStorage.setItem('mausam_alerts', state.alertsEnabled);
    localStorage.setItem('mausam_city', state.currentCity);
  }

  /* --------------------------------------------------------------------------
     4. UI Bindings & Handlers
     -------------------------------------------------------------------------- */
  function initUI() {
    // City switcher
    document.getElementById('citySelector').addEventListener('change', (e) => {
      state.currentCity = e.target.value;
      saveSettings();
      loadCityData(state.currentCity);
    });

    // Metric/Imperial Button group switch
    const unitButtons = document.querySelectorAll('#unitToggleContainer button');
    unitButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        unitButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.unit = btn.getAttribute('data-unit');
        document.getElementById('modalUnitSelect').value = state.unit;
        saveSettings();
        updateTemperatureReadouts();
      });
    });

    // 3-way Theme toggler actions
    const themeButtons = document.querySelectorAll('#themeToggleContainer button');
    themeButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        themeButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.theme = btn.getAttribute('data-theme');
        saveSettings();
        updateThemeMode(state.theme);
      });
    });
    // Set initial active button
    themeButtons.forEach(b => {
      if (b.getAttribute('data-theme') === state.theme) {
        b.classList.add('active');
      } else {
        b.classList.remove('active');
      }
    });

    // Settings Modal triggers
    const settingsModal = document.getElementById('settingsModal');
    document.getElementById('openSettingsBtn').addEventListener('click', () => {
      settingsModal.classList.add('active');
    });
    document.getElementById('closeSettingsBtn').addEventListener('click', () => {
      settingsModal.classList.remove('active');
    });
    document.getElementById('resetSettingsBtn').addEventListener('click', () => {
      state.unit = "C";
      state.theme = "auto";
      state.animationIntensity = "high";
      state.alertsEnabled = true;
      updateUnitToggleUI();
      document.getElementById('modalUnitSelect').value = "C";
      document.getElementById('animationIntensitySelect').value = "high";
      document.getElementById('alertNotificationsCheckbox').checked = true;
      
      themeButtons.forEach(b => {
        if (b.getAttribute('data-theme') === "auto") b.classList.add('active');
        else b.classList.remove('active');
      });

      saveSettings();
      updateThemeMode("auto");
      updateTemperatureReadouts();
      restartCanvasOverlay();
      renderAlerts();
    });

    document.getElementById('saveSettingsBtn').addEventListener('click', () => {
      state.unit = document.getElementById('modalUnitSelect').value;
      updateUnitToggleUI();
      state.animationIntensity = document.getElementById('animationIntensitySelect').value;
      state.alertsEnabled = document.getElementById('alertNotificationsCheckbox').checked;
      
      saveSettings();
      updateThemeMode(state.theme);
      updateTemperatureReadouts();
      restartCanvasOverlay();
      renderAlerts();
      
      settingsModal.classList.remove('active');
    });

    // Flip Card Action
    document.getElementById('flipToBackBtn').addEventListener('click', () => {
      document.getElementById('aqiCardContainer').classList.add('flipped');
    });
    document.getElementById('flipToFrontBtn').addEventListener('click', () => {
      document.getElementById('aqiCardContainer').classList.remove('flipped');
    });

    // Force Refresh Action with Loader Simulation
    document.getElementById('refreshBtn').addEventListener('click', () => {
      const btn = document.getElementById('refreshBtn');
      btn.style.pointerEvents = 'none'; // prevent multiple spam clicks during load
      btn.style.opacity = '0.6';

      const skeletonEls = document.querySelectorAll(
        '#heroCard .city-name, #heroCard .date-string, #heroCard .temperature-container, #heroCard .weather-desc, #heroCard .feels-like-box, #heroCard .last-updated'
      );
      skeletonEls.forEach(el => {
        el.classList.add('skeleton', 'skeleton-text');
      });

      // Calculate fresh random fluctuations
      const profile = CITIES[state.currentCity];
      if (profile) {
        const tOffset = (Math.random() - 0.5) * 1.5;
        state.temp = Math.max(profile.baseTemp - 5, Math.min(profile.baseTemp + 5, profile.baseTemp + tOffset));

        const hOffset = Math.round((Math.random() - 0.5) * 10);
        state.humidity = Math.max(profile.baseHum - 12, Math.min(profile.baseHum + 12, profile.baseHum + hOffset));

        const pOffset = Math.round((Math.random() - 0.5) * 6);
        state.pressure = Math.round(profile.basePres + pOffset);
        state.pressureTrend = Math.random() > 0.5 ? "rising" : "falling";

        const wOffset = Math.round((Math.random() - 0.5) * 4);
        state.windSpeed = Math.max(profile.baseWind - 5, Math.min(profile.baseWind + 8, profile.baseWind + wOffset));
        state.windGust = Math.round(state.windSpeed * (1.2 + Math.random() * 0.2));

        const dOffset = Math.round((Math.random() - 0.5) * 30);
        state.windDir = (profile.baseWindDir + dOffset + 360) % 360;

        const aOffset = Math.round((Math.random() - 0.5) * 20);
        state.aqi = Math.round(Math.max(profile.baseAqi - 30, Math.min(profile.baseAqi + 30, profile.baseAqi + aOffset)));
        
        recalculateIndices();
      }

      setTimeout(() => {
        try {
          updateUIElements();
          restartCanvasOverlay(); // Redraw animations
          
          skeletonEls.forEach(el => {
            el.classList.remove('skeleton', 'skeleton-text');
          });
        } catch (e) {
          console.error("Mausam Force Refresh Error:", e);
        } finally {
          btn.style.pointerEvents = 'auto';
          btn.style.opacity = '1';
        }
      }, 600);
    });

    // Hover Parallax Weather Icon
    const heroCard = document.getElementById('heroCard');
    const parallaxEl = document.getElementById('weatherIconParallax');
    heroCard.addEventListener('mousemove', (e) => {
      const rect = heroCard.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      
      // Scale translation offsets
      const tiltX = (y / (rect.height / 2)) * -12; 
      const tiltY = (x / (rect.width / 2)) * 12;
      
      parallaxEl.style.transform = `rotateX(${tiltX}deg) rotateY(${tiltY}deg) translateZ(20px)`;
    });
    heroCard.addEventListener('mouseleave', () => {
      parallaxEl.style.transform = `rotateX(0deg) rotateY(0deg) translateZ(0px)`;
    });

    // Download Postcard Trigger
    document.getElementById('exportCardBtn').addEventListener('click', exportWeatherPostcard);
  }

  /* --------------------------------------------------------------------------
     5. Climate Data Load & Calculation Systems
     -------------------------------------------------------------------------- */
  function loadCityData(cityName) {
    const profile = CITIES[cityName];
    if (!profile) return;

    state.temp = profile.baseTemp;
    state.humidity = profile.baseHum;
    state.pressure = profile.basePres;
    state.windSpeed = profile.baseWind;
    state.windGust = Math.round(profile.baseWind * 1.35);
    state.windDir = profile.baseWindDir;
    state.visibility = profile.baseVis;
    state.cloudCover = profile.baseCloud;
    state.aqi = profile.baseAqi;
    state.uv = profile.baseUv;
    state.weatherCondition = profile.weatherCondition;
    state.pressureTrend = Math.random() > 0.5 ? "rising" : "falling";
    
    recalculateIndices();
    updateUIElements();
    restartCanvasOverlay();
  }

  function recalculateIndices() {
    // Comfort Index Calculation (based on temp & humidity)
    const t = state.temp;
    const h = state.humidity;
    
    if (t >= 38) {
      state.comfortIndex = "Scorching";
    } else if (t >= 30 && h >= 70) {
      state.comfortIndex = "Muggy";
    } else if (t >= 25 && t < 30 && h < 65) {
      state.comfortIndex = "Pleasant";
    } else if (t >= 15 && t < 25) {
      state.comfortIndex = "Comfortable";
    } else if (t < 15) {
      state.comfortIndex = "Chilly";
    } else {
      state.comfortIndex = "Warm";
    }

    // Heat index (feels like) calculation formula approximations
    state.feelsLike = Math.round(t + 0.12 * h + 0.05 * (t - 25));

    // Precipitation simulation based on condition & humidity
    if (state.weatherCondition === "rainy") {
      state.precipitation = Math.round((h - 70) * 1.2 + Math.random() * 5);
      state.precipitation = Math.max(10, state.precipitation);
    } else if (state.weatherCondition === "cloudy") {
      state.precipitation = Math.random() > 0.4 ? Math.round(Math.random() * 4 + 1) : 0;
    } else {
      state.precipitation = 0;
    }
  }

  /* --------------------------------------------------------------------------
     6. UI Render Core (Data Bindings)
     -------------------------------------------------------------------------- */
  function updateUIElements() {
    // Basic text updates
    document.getElementById('dispCity').innerText = `${CITIES[state.currentCity].name}, ${CITIES[state.currentCity].region}`;
    document.getElementById('dispCondition').innerText = getConditionDisplayName(state.weatherCondition);
    document.getElementById('dispHumidity').innerText = `${state.humidity}%`;
    document.getElementById('dispVisibility').innerText = `${state.visibility} km`;
    document.getElementById('dispPressure').innerHTML = `${state.pressure} hPa <span class="trend-arrow" style="color: ${state.pressureTrend === 'rising' ? 'var(--success-color)' : 'var(--danger-color)'}">${state.pressureTrend === 'rising' ? '↑' : '↓'}</span>`;
    document.getElementById('dispDewPoint').innerText = `${calculateDewPoint(state.temp, state.humidity)}°C`;
    document.getElementById('dispCloudCover').innerText = `${state.cloudCover}%`;
    document.getElementById('dispPrecipitation').innerText = `${state.precipitation} mm`;
    
    // Updates for icons
    updateCloudCoverIcon(state.cloudCover);

    // Weather SVGs Rendering
    drawWeatherIcon('primaryWeatherSvg', state.weatherCondition, false);

    // Update Temperature metrics
    updateTemperatureReadouts();

    // Timestamp
    state.lastUpdated = new Date();
    updateTimestampDisplay();

    // AQI Gauge & Breakdown
    renderAqiCard();

    // UV Index Progress
    renderUvCard();

    // Sunrise & Sunset Arc positioning
    renderSunriseSunsetArc();

    // Wind Compass
    renderWindCompass();

    // Moon Phase Age & Path Render
    renderMoonPhase();

    // SVGs/Canvas charts: 5-Day Forecast strip & sparklines
    renderForecastStripAndSparkline();

    // System Alert Carousel
    renderAlerts();

    // Local Rain Radar
    renderRadar();
  }

  function getConditionDisplayName(cond) {
    const list = {
      clear: "Clear Skies",
      cloudy: "Overcast Clouds",
      rainy: "Monsoon Rains",
      hazy: "Hazy Atmosphere"
    };
    return list[cond] || cond;
  }

  function updateTemperatureReadouts() {
    const tempValEl = document.getElementById('dispTemp');
    const tempUnitEl = document.getElementById('dispTempUnit');
    const feelsLikeValEl = document.getElementById('dispFeelsLike');
    const comfortTagEl = document.getElementById('dispComfortIndex');

    const dispT = convertTemp(state.temp);
    const dispFeels = convertTemp(state.feelsLike);

    tempValEl.innerText = Math.round(dispT);
    tempUnitEl.innerText = `°${state.unit}`;
    feelsLikeValEl.innerText = `${Math.round(dispFeels)}°${state.unit}`;

    // Comfort indicator styling
    comfortTagEl.innerText = state.comfortIndex;
    comfortTagEl.className = "comfort-tag"; // reset
    if (state.comfortIndex === "Scorching") comfortTagEl.classList.add('scorching');
    else if (state.comfortIndex === "Muggy") comfortTagEl.classList.add('muggy');
    else if (state.comfortIndex === "Pleasant" || state.comfortIndex === "Comfortable") comfortTagEl.classList.add('pleasant');
    else if (state.comfortIndex === "Chilly") comfortTagEl.classList.add('chilly');
    else comfortTagEl.classList.add('muggy');

    // Sync button toggle in header
    updateUnitToggleUI();

    // Cascade conversions to forecast rows & timeline (if loaded)
    updateHourlyTimelineUnits();
    updateForecastListUnits();
  }

  function convertTemp(celsius) {
    if (state.unit === "F") {
      return (celsius * 9) / 5 + 32;
    }
    return celsius;
  }

  function updateTimestampDisplay() {
    const options = { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true };
    document.getElementById('dispLastUpdated').innerText = state.lastUpdated.toLocaleTimeString('en-US', options);
    
    // Render standard readable date
    const dOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    document.getElementById('dispDate').innerText = state.lastUpdated.toLocaleDateString('en-IN', dOptions);
  }

  function calculateDewPoint(t, h) {
    // Magnus-Tetens approximation formula
    const a = 17.27;
    const b = 237.7;
    const alpha = ((a * t) / (b + t)) + Math.log(h / 100);
    return Math.round((b * alpha) / (a - alpha));
  }

  function updateCloudCoverIcon(cloudAmt) {
    const cloudIconEl = document.getElementById('cloudCoverIcon');
    if (cloudAmt > 80) cloudIconEl.innerText = "☁️";
    else if (cloudAmt > 40) cloudIconEl.innerText = "⛅";
    else cloudIconEl.innerText = "☀️";
  }

  /* --------------------------------------------------------------------------
     7. Custom Widget Rendering Algorithms
     -------------------------------------------------------------------------- */

  // AQI Radial Dial
  function renderAqiCard() {
    const aqi = state.aqi;
    document.getElementById('dispAqiNum').innerText = aqi;

    // CPCB AQI Standard Categories
    let category = "Good";
    let colorVar = "var(--aqi-good)";
    let desc = "Minimal impact. Good air quality.";
    
    if (aqi <= 50) {
      category = "Good";
      colorVar = "var(--aqi-good)";
      desc = "Minimal impact. Clean air.";
    } else if (aqi <= 100) {
      category = "Satisfactory";
      colorVar = "var(--aqi-satisfactory)";
      desc = "Minor breathing discomfort for sensitive people.";
    } else if (aqi <= 200) {
      category = "Moderate";
      colorVar = "var(--aqi-moderate)";
      desc = "Breathing discomfort for asthma, lung, and heart patients.";
    } else if (aqi <= 300) {
      category = "Poor";
      colorVar = "var(--aqi-poor)";
      desc = "Breathing discomfort to most people on prolonged exposure.";
    } else if (aqi <= 400) {
      category = "Very Poor";
      colorVar = "var(--aqi-very-poor)";
      desc = "Respiratory illness on prolonged exposure.";
    } else {
      category = "Severe";
      colorVar = "var(--aqi-severe)";
      desc = "Affects healthy people and seriously impacts those with existing diseases.";
    }

    const badge = document.getElementById('dispAqiCategory');
    badge.innerText = category;
    badge.style.backgroundColor = colorVar;
    document.getElementById('dispAqiAdvisory').innerText = desc;
    document.getElementById('aqiCardContainer').style.setProperty('--aqi-color', colorVar);

    // Radial dash offset
    // Stroke circumference = 2 * PI * 40 = ~251.2
    const fillPercent = Math.min(aqi / 300, 1); // Clamp visual gauge sweep up to 300 (poor/very poor threshold)
    const strokeOffset = 251 - (251 * fillPercent);
    document.getElementById('aqiGaugeFill').style.strokeDashoffset = strokeOffset;

    // Pollutants Breakdown calculations
    const pm25 = Math.round(aqi * 0.58 + 3);
    const pm10 = Math.round(aqi * 1.1 + 8);
    const no2 = Math.round(aqi * 0.15 + 2);
    const o3 = Math.round(aqi * 0.28 + 4);

    document.getElementById('valPm25').innerText = `${pm25} µg/m³`;
    document.getElementById('valPm10').innerText = `${pm10} µg/m³`;
    document.getElementById('valNo2').innerText = `${no2} µg/m³`;
    document.getElementById('valO3').innerText = `${o3} µg/m³`;

    // Max values for safety limits (24 hr standards: PM2.5=60, PM10=100, NO2=80, O3=100)
    document.getElementById('barPm25').style.width = `${Math.min((pm25 / 120) * 100, 100)}%`;
    document.getElementById('barPm25').style.backgroundColor = getAqiSubColor(pm25, 30, 60, 90);
    
    document.getElementById('barPm10').style.width = `${Math.min((pm10 / 200) * 100, 100)}%`;
    document.getElementById('barPm10').style.backgroundColor = getAqiSubColor(pm10, 50, 100, 250);

    document.getElementById('barNo2').style.width = `${Math.min((no2 / 120) * 100, 100)}%`;
    document.getElementById('barNo2').style.backgroundColor = getAqiSubColor(no2, 40, 80, 180);

    document.getElementById('barO3').style.width = `${Math.min((o3 / 180) * 100, 100)}%`;
    document.getElementById('barO3').style.backgroundColor = getAqiSubColor(o3, 50, 100, 168);
  }

  function getAqiSubColor(val, low, mid, high) {
    if (val <= low) return "var(--success-color)";
    if (val <= mid) return "var(--warning-color)";
    if (val <= high) return "var(--danger-color)";
    return "var(--aqi-severe)";
  }

  // UV Progress Slider
  function renderUvCard() {
    const uv = state.uv;
    document.getElementById('dispUvVal').innerText = uv;

    let rating = "Low";
    let badgeClass = "uv-low";
    let advice = "Safe sun exposure: ~45 mins. Minimal protection needed.";
    
    if (uv <= 2) {
      rating = "Low";
      badgeClass = "uv-low";
      advice = "Safe sun exposure: ~45-60 mins. Minimal protection required.";
    } else if (uv <= 5) {
      rating = "Moderate";
      badgeClass = "uv-mod";
      advice = "Safe sun exposure: ~30-45 mins. Wear sunglasses and SPF 15+.";
    } else if (uv <= 7) {
      rating = "High";
      badgeClass = "uv-high";
      advice = "Safe sun exposure: ~20-30 mins. Seek shade, wear sun hat.";
    } else {
      rating = "Very High / Extreme";
      badgeClass = "uv-high";
      advice = "Safe sun exposure: < 15 mins. Avoid mid-day sun. Wear SPF 30+.";
    }

    const badge = document.getElementById('dispUvRating');
    badge.innerText = rating;
    badge.className = `uv-rating-badge ${badgeClass}`;
    document.getElementById('dispUvAdvice').innerText = advice;

    // Slide marker position along UV progress
    const pct = (uv / 12) * 100; // standard UV scale max is ~12
    document.getElementById('uvProgressFill').style.width = `${pct}%`;
  }

  // Sunrise/Sunset Path Positioner
  function renderSunriseSunsetArc() {
    // Coordinates mapping along semi-circle: Center (100, 90), Radius = 80
    // Sunrise 5:45 AM (5.75 hrs), Sunset 7:15 PM (19.25 hrs)
    const riseHour = 5.75;
    const setHour = 19.25;
    const totalDaylight = setHour - riseHour;

    // Get current hour representation
    const now = new Date();
    const currHour = now.getHours() + (now.getMinutes() / 60) + (now.getSeconds() / 3600);

    const indicator = document.getElementById('sunIndicator');
    
    if (currHour >= riseHour && currHour <= setHour) {
      const elapsed = currHour - riseHour;
      const fraction = elapsed / totalDaylight;
      
      // Semicircle: from 180 degrees (left, sunrise) to 0 degrees (right, sunset)
      const angleDeg = 180 - (fraction * 180);
      const angleRad = angleDeg * (Math.PI / 180);
      
      const cx = 100 + 80 * Math.cos(angleRad);
      const cy = 90 - 80 * Math.sin(angleRad);
      
      indicator.setAttribute('cx', cx);
      indicator.setAttribute('cy', cy);
      indicator.style.opacity = "1";
    } else {
      // Sun is below horizon. Sit at horizon edge
      indicator.setAttribute('cx', currHour < riseHour ? 20 : 180);
      indicator.setAttribute('cy', 90);
      indicator.style.opacity = "0.3"; // low opacity at night
    }

    // Day length text formatting
    const totalMins = Math.round(totalDaylight * 60);
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    document.getElementById('dispDayLength').innerText = `${h}h ${m}m`;

    // Simulated day length delta comparison
    const deltaSeconds = Math.round((Math.sin(now.getDate() / 15) * 50) + 10);
    const sign = deltaSeconds >= 0 ? "+" : "-";
    document.getElementById('dispDayLengthDiff').innerText = `${sign}${Math.abs(deltaSeconds)}s compared to yesterday`;
  }

  // Compass Indicator Easing
  function renderWindCompass() {
    const dir = state.windDir;
    const speed = state.windSpeed;
    const gust = state.windGust;

    document.getElementById('dispWindSpeed').innerText = speed;
    document.getElementById('dispWindGust').innerText = `${gust} km/h`;
    
    const cardinal = getWindCardinalDirection(dir);
    document.getElementById('dispWindDirection').innerText = `${cardinal} (${dir}°)`;

    // Needle rotation transform
    const needle = document.getElementById('compassNeedle');
    // Rotate needle matching the wind direction (pointing towards N means wind coming from S, standard compass point)
    needle.style.transform = `rotate(${dir}deg)`;
  }

  function getWindCardinalDirection(deg) {
    const directions = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
    const index = Math.round(((deg % 360) / 22.5)) % 16;
    return directions[index];
  }

  function renderRadar() {
    const cond = state.weatherCondition;
    const t1 = document.getElementById('radarTarget1');
    const t2 = document.getElementById('radarTarget2');
    const t3 = document.getElementById('radarTarget3');
    const statusMsg = document.querySelector('.radar-status-msg');
    
    if (!t1 || !t2 || !t3) return;

    if (cond === "rainy") {
      t1.style.display = "block";
      t1.style.backgroundColor = "var(--danger-color)"; // Red storm cells
      t1.style.width = "10px";
      t1.style.height = "10px";
      
      t2.style.display = "block";
      t2.style.backgroundColor = "var(--warning-color)"; // Heavy cells
      t2.style.width = "8px";
      t2.style.height = "8px";

      t3.style.display = "block";
      t3.style.backgroundColor = "var(--danger-color)";
      t3.style.width = "12px";
      t3.style.height = "12px";

      if (statusMsg) {
        statusMsg.innerText = "Monsoonal cell activity detected: Heavy rain";
        statusMsg.style.color = "var(--danger-color)";
      }
    } else if (cond === "cloudy") {
      t1.style.display = "block";
      t1.style.backgroundColor = "var(--success-color)"; // Light green cells
      t1.style.width = "6px";
      t1.style.height = "6px";

      t2.style.display = "none";
      t3.style.display = "block";
      t3.style.backgroundColor = "var(--info-color)";
      t3.style.width = "5px";
      t3.style.height = "5px";

      if (statusMsg) {
        statusMsg.innerText = "Scattered light returns: Overcast skies";
        statusMsg.style.color = "var(--text-muted)";
      }
    } else {
      // Clear or Hazy - No rain cells!
      t1.style.display = "none";
      t2.style.display = "none";
      t3.style.display = "none";
      if (statusMsg) {
        statusMsg.innerText = cond === "hazy" ? "Haze suspension: Low radar reflectivity" : "No precipitation echoes detected: Clear skies";
        statusMsg.style.color = "var(--text-muted)";
      }
    }
  }

  // Moon Phase Astronomical Indicator
  function renderMoonPhase() {
    // Approximate Age since known New Moon (Jan 6, 2000)
    const baseNewMoon = new Date(2000, 0, 6, 18, 14, 0);
    const today = new Date();
    const msDiff = today.getTime() - baseNewMoon.getTime();
    const daysDiff = msDiff / (1000 * 60 * 60 * 24);
    const cycle = 29.530588853;
    const age = daysDiff % cycle;
    
    const illumination = 50 * (1 - Math.cos((age * 2 * Math.PI) / cycle));
    
    let phaseName = "New Moon";
    if (age < 1.845) phaseName = "New Moon";
    else if (age < 5.536) phaseName = "Waxing Crescent";
    else if (age < 9.228) phaseName = "First Quarter";
    else if (age < 12.919) phaseName = "Waxing Gibbous";
    else if (age < 16.610) phaseName = "Full Moon";
    else if (age < 20.302) phaseName = "Waning Gibbous";
    else if (age < 23.993) phaseName = "Third Quarter";
    else if (age < 27.684) phaseName = "Waning Crescent";
    else phaseName = "New Moon";

    document.getElementById('dispMoonPhase').innerText = phaseName;
    document.getElementById('dispMoonIllum').innerText = `${Math.round(illumination)}%`;
    document.getElementById('moonCardContent').setAttribute('title', phaseName);

    // Calculate dynamic crescent shadows using SVG path
    const pct = illumination / 100;
    const rx = Math.abs(40 * (pct - 0.5)); // ellipse horizontal radius (inner moon radius is 40)
    const sweepLit = (age < cycle / 2) ? 1 : 0; // waxing vs waning
    const sweepShadow = (pct < 0.5) ? (1 - sweepLit) : sweepLit;

    let d = "";
    if (pct < 0.02) {
      d = ""; // New Moon: completely black
    } else if (pct > 0.98) {
      d = "M 50,10 A 40,40 0 1,1 50,90 A 40,40 0 1,1 50,10"; // Full Moon: fully lit
    } else {
      // Lit path bounding semicircle on one side, and terminator ellipse on other
      d = `M 50,10 A 40,40 0 0,${sweepLit} 50,90 `;
      d += `A ${rx},40 0 0,${sweepShadow} 50,10`;
    }
    document.getElementById('moonLitPath').setAttribute('d', d);

    // Rise / Set estimations
    // New Moon rises at sunrise, Full moon rises at sunset, etc.
    const fractionOfCycle = age / cycle;
    let riseOffset = fractionOfCycle * 24; // Hours after sunrise
    let riseHour = (5.75 + riseOffset) % 24;
    let setHour = (riseHour + 12) % 24;

    document.getElementById('dispMoonrise').innerText = formatClockHour(riseHour);
    document.getElementById('dispMoonset').innerText = formatClockHour(setHour);
  }

  function formatClockHour(hourDecimal) {
    let hrs = Math.floor(hourDecimal);
    let mins = Math.floor((hourDecimal - hrs) * 60);
    const ampm = hrs >= 12 ? 'PM' : 'AM';
    hrs = hrs % 12;
    hrs = hrs ? hrs : 12; // 0 should be 12
    const padMins = mins < 10 ? '0' + mins : mins;
    return `${hrs}:${padMins} ${ampm}`;
  }

  // 5-Day Strip and Sparkline
  let forecastDataCache = [];
  function renderForecastStripAndSparkline() {
    const base = state.temp;
    const strip = document.getElementById('forecastStrip');
    strip.innerHTML = "";

    forecastDataCache = [];
    const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const todayIndex = new Date().getDay();

    for (let i = 0; i < 5; i++) {
      const dayName = i === 0 ? "Today" : daysOfWeek[(todayIndex + i) % 7];
      const maxOffset = (Math.sin(i * 1.5) * 2) + (Math.cos(i) * 1.5);
      const minOffset = -5 - (Math.sin(i) * 1);
      
      const maxC = Math.round(base + maxOffset);
      const minC = Math.round(base + minOffset);
      const humidityVal = Math.round(state.humidity + (minOffset * 2.5));
      const windVal = Math.round(state.windSpeed + (maxOffset * 1.5));
      
      // Climate dependent rain probability logic
      let precipProb = 10;
      let dayCond = "clear";
      if (state.weatherCondition === "rainy") {
        precipProb = Math.round(85 - (i * 8) + (Math.random() * 10));
        dayCond = precipProb > 60 ? "rainy" : "cloudy";
      } else if (state.weatherCondition === "cloudy") {
        precipProb = Math.round(40 + (Math.sin(i) * 15));
        dayCond = "cloudy";
      } else if (state.weatherCondition === "hazy") {
        precipProb = 15;
        dayCond = "hazy";
      } else {
        precipProb = Math.round(Math.max(5, 20 - (i * 3)));
        dayCond = "clear";
      }
      precipProb = Math.max(0, Math.min(100, precipProb));

      forecastDataCache.push({ maxC, minC, dayName, condition: dayCond, humidity: humidityVal, wind: windVal, precip: precipProb });

      // Create DOM Row
      const row = document.createElement('div');
      row.className = `forecast-row ${i === 0 ? 'today' : ''}`;
      row.innerHTML = `
        <div class="forecast-summary-line">
          <span class="forecast-day-name">${dayName}</span>
          <div class="forecast-icon-temp">
            <svg id="fcIcon-${i}" viewBox="0 0 100 100"></svg>
            <div class="forecast-temp-range">
              <span class="max" data-temp-c="${maxC}">${Math.round(convertTemp(maxC))}°</span>
              <span class="min" data-temp-c="${minC}">${Math.round(convertTemp(minC))}°</span>
            </div>
          </div>
          <div class="forecast-precip-bar">
            <div class="precip-droplet-wrap">
              <div class="precip-droplet-fill" style="height: ${precipProb}%;"></div>
            </div>
            <span class="precip-percent">${precipProb}%</span>
          </div>
        </div>
        <div class="forecast-details-expand">
          <div class="details-grid">
            <div class="detail-item-col">
              <span class="lbl">Humidity</span>
              <span class="val">${humidityVal}%</span>
            </div>
            <div class="detail-item-col">
              <span class="lbl">Wind</span>
              <span class="val">${windVal} km/h</span>
            </div>
            <div class="detail-item-col">
              <span class="lbl">Rain Prob</span>
              <span class="val">${precipProb}%</span>
            </div>
          </div>
        </div>
      `;

      // Expandable list bindings
      row.addEventListener('click', () => {
        const expanded = row.classList.contains('expanded');
        document.querySelectorAll('.forecast-row').forEach(r => r.classList.remove('expanded'));
        if (!expanded) row.classList.add('expanded');
      });

      strip.appendChild(row);
      drawWeatherIcon(`fcIcon-${i}`, dayCond, true);
    }

    // Sparkline Draw Logic
    drawSparkline();

    // Trigger Hourly Timeline too
    renderHourlyTimeline();
  }

  function updateForecastListUnits() {
    document.querySelectorAll('.forecast-temp-range span').forEach(el => {
      const c = parseFloat(el.getAttribute('data-temp-c'));
      el.innerText = `${Math.round(convertTemp(c))}°`;
    });
  }

  function drawSparkline() {
    const svg = document.getElementById('sparklineSvg');
    const path = document.getElementById('sparklinePath');
    const area = document.getElementById('sparklineArea');
    const pointsG = document.getElementById('sparklinePoints');
    pointsG.innerHTML = "";

    const data = forecastDataCache.map(d => d.maxC);
    const minD = Math.min(...data) - 2;
    const maxD = Math.max(...data) + 2;
    const range = maxD - minD;

    // SVG coordinates
    // Width = 500, Height = 100. Let's pad y from 10 to 90
    const points = [];
    for (let i = 0; i < 5; i++) {
      const x = 50 + (i * 100);
      const ratio = (data[i] - minD) / range;
      const y = 90 - (ratio * 70); // invert for svg y origin
      points.push({ x, y, temp: data[i] });
    }

    // SVG Path d string
    let pathD = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < 5; i++) {
      // Bezier control coordinates for curved sparkline
      const prev = points[i - 1];
      const curr = points[i];
      const cpX1 = prev.x + 50;
      const cpY1 = prev.y;
      const cpX2 = curr.x - 50;
      const cpY2 = curr.y;
      pathD += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${curr.x} ${curr.y}`;
    }
    path.setAttribute('d', pathD);

    // Area fill path string
    const areaD = pathD + ` L 450 100 L 50 100 Z`;
    area.setAttribute('d', areaD);

    // Draw dots and text tags
    points.forEach((pt, index) => {
      // Circle dot
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', pt.x);
      circle.setAttribute('cy', pt.y);
      circle.setAttribute('r', '4');
      circle.setAttribute('fill', '#fff');
      circle.setAttribute('stroke', 'var(--primary-color)');
      circle.setAttribute('stroke-width', '2');
      pointsG.appendChild(circle);

      // Temp text above point
      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', pt.x);
      text.setAttribute('y', pt.y - 10);
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('fill', 'var(--text-main)');
      text.setAttribute('font-size', '10px');
      text.setAttribute('font-family', 'var(--font-secondary)');
      text.setAttribute('font-weight', '600');
      text.setAttribute('data-temp-c', pt.temp);
      text.innerText = `${Math.round(convertTemp(pt.temp))}°`;
      pointsG.appendChild(text);
    });
  }

  // Hourly scroll timeline
  let hourlyDataCache = [];
  function renderHourlyTimeline() {
    const strip = document.getElementById('hourlyTimelineStrip');
    strip.innerHTML = "";
    hourlyDataCache = [];

    const now = new Date();
    const baseT = state.temp;
    const cond = state.weatherCondition;

    for (let i = 0; i < 8; i++) {
      const hour = new Date(now.getTime() + (i * 60 * 60 * 1000));
      const hrString = i === 0 ? "Now" : hour.toLocaleTimeString('en-US', { hour: '2-digit', hour12: true, minute: '2-digit' }).replace(':00', '');

      // temperature curve
      const hrVal = hour.getHours();
      // peak at 15:00 (3pm), coolest at 05:00 (5am)
      const diurnalOffset = Math.sin(((hrVal - 9) / 24) * 2 * Math.PI) * 3;
      const hourlyTemp = baseT + diurnalOffset;

      // slightly vary condition
      let hourlyCond = cond;
      if (Math.random() > 0.75 && i > 2) {
        const options = ["clear", "cloudy", "rainy", "hazy"];
        hourlyCond = options[Math.floor(Math.random() * options.length)];
      }

      hourlyDataCache.push({ hourLabel: hrString, tempC: hourlyTemp, condition: hourlyCond });

      const card = document.createElement('div');
      card.className = "hourly-card";
      card.innerHTML = `
        <span class="hour">${hrString}</span>
        <svg id="hourlyIcon-${i}" viewBox="0 0 100 100"></svg>
        <span class="temp" data-temp-c="${hourlyTemp}">${Math.round(convertTemp(hourlyTemp))}°</span>
      `;
      strip.appendChild(card);
      drawWeatherIcon(`hourlyIcon-${i}`, hourlyCond, true);
    }
  }

  function updateHourlyTimelineUnits() {
    document.querySelectorAll('.hourly-card .temp').forEach((el, index) => {
      if (hourlyDataCache[index]) {
        const c = hourlyDataCache[index].tempC;
        el.innerText = `${Math.round(convertTemp(c))}°`;
      }
    });
    // Also update SVG Sparkline text numbers
    document.querySelectorAll('#sparklinePoints text').forEach(el => {
      const c = parseFloat(el.getAttribute('data-temp-c'));
      el.innerText = `${Math.round(convertTemp(c))}°`;
    });
  }

  // System Alerts Drawer
  function renderAlerts() {
    const container = document.getElementById('alertBannerContainer');
    container.innerHTML = "";
    
    if (state.alertsTimer) clearInterval(state.alertsTimer);

    if (!state.alertsEnabled) return;

    const profile = CITIES[state.currentCity];
    const alerts = profile.customAlerts.filter(a => !state.dismissedAlertIds.has(a.id));

    if (alerts.length === 0) return;

    // Show initial alert
    displayAlertIndex(alerts, 0);

    // Carousel transition timer if >1 alert active
    if (alerts.length > 1) {
      state.activeAlertIndex = 0;
      state.alertsTimer = setInterval(() => {
        state.activeAlertIndex = (state.activeAlertIndex + 1) % alerts.length;
        displayAlertIndex(alerts, state.activeAlertIndex);
      }, 5000);
    }
  }

  function displayAlertIndex(alertsList, index) {
    const container = document.getElementById('alertBannerContainer');
    const alert = alertsList[index];
    if (!alert) return;

    const severityIcon = alert.severity === "severe" ? "⚠️" : "🔔";
    
    container.innerHTML = `
      <div class="alert-banner severity-${alert.severity}">
        <div class="alert-content">
          <span class="alert-icon">${severityIcon}</span>
          <div class="alert-text">
            <h4>${alert.type.toUpperCase()}</h4>
            <p>${alert.text}</p>
          </div>
        </div>
        <button class="alert-close-btn" title="Dismiss Alert">&times;</button>
      </div>
    `;

    // Click to dismiss
    container.querySelector('.alert-close-btn').addEventListener('click', () => {
      state.dismissedAlertIds.add(alert.id);
      renderAlerts(); // Re-render
    });
  }

  /* --------------------------------------------------------------------------
     8. Weather Vector Drawing Canvas/SVG Helper
     -------------------------------------------------------------------------- */
  function drawWeatherIcon(svgId, condition, isStatic) {
    const svg = document.getElementById(svgId);
    if (!svg) return;
    svg.innerHTML = "";

    const gradientId = `grad-${svgId}`;

    if (condition === "clear") {
      // Glow and Sun Circle
      const isNight = isNightHour();
      if (!isNight) {
        svg.innerHTML = `
          <defs>
            <radialGradient id="${gradientId}" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#fffb14" />
              <stop offset="100%" stop-color="#ff7b00" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="22" fill="url(#${gradientId})" class="${isStatic ? '' : 'sun-rotate'}" />
          <!-- Sunrays -->
          <g stroke="#ff7b00" stroke-width="4" stroke-linecap="round">
            <line x1="50" y1="14" x2="50" y2="24" />
            <line x1="50" y1="76" x2="50" y2="86" />
            <line x1="14" y1="50" x2="24" y2="50" />
            <line x1="76" y1="50" x2="86" y2="50" />
            <line x1="24.5" y1="24.5" x2="31.5" y2="31.5" />
            <line x1="68.5" y1="68.5" x2="75.5" y2="75.5" />
            <line x1="75.5" y1="24.5" x2="68.5" y2="31.5" />
            <line x1="31.5" y1="68.5" x2="24.5" y2="75.5" />
          </g>
        `;
      } else {
        // Moon & stars
        svg.innerHTML = `
          <path d="M42,26 A24,24 0 1,0 74,58 A18,18 0 1,1 42,26 Z" fill="#dddfeb" />
          <circle cx="75" cy="25" r="1.5" fill="#fff" class="twinkle-slow" />
          <circle cx="25" cy="20" r="1" fill="#fff" class="twinkle-fast" />
          <circle cx="80" cy="45" r="2" fill="#fff" class="twinkle-slow" />
        `;
      }
    } else if (condition === "cloudy") {
      svg.innerHTML = `
        <defs>
          <linearGradient id="${gradientId}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#fff" />
            <stop offset="100%" stop-color="#94a3b8" />
          </linearGradient>
        </defs>
        <!-- Background cloud -->
        <path d="M42 34a12 12 0 0 1 22.8-4.8c4.2 0 7.2 3.6 7.2 7.8 0 4.2-3.6 7.2-7.8 7.2H42c-5.4 0-10-4.6-10-10s4.6-10 10-10c.8 0 1.6.1 2.4.3" fill="url(#${gradientId})" opacity="0.6" transform="translate(-10, -5) scale(0.9)" />
        <!-- Foreground cloud -->
        <path d="M45 42a15 15 0 0 1 28.5-6c5.2 0 9 4.5 9 9.8s-3.8 9.8-9 9.8H45c-6.8 0-12.5-5.7-12.5-12.5S38.2 30.5 45 30.5c1 0 2 .1 3 .4" fill="url(#${gradientId})" class="${isStatic ? '' : 'cloud-sway'}" />
      `;
    } else if (condition === "rainy") {
      svg.innerHTML = `
        <defs>
          <linearGradient id="${gradientId}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#cbd5e1" />
            <stop offset="100%" stop-color="#475569" />
          </linearGradient>
        </defs>
        <path d="M45 38a15 15 0 0 1 28.5-6c5.2 0 9 4.5 9 9.8s-3.8 9.8-9 9.8H45c-6.8 0-12.5-5.7-12.5-12.5S38.2 26.5 45 26.5c1 0 2 .1 3 .4" fill="url(#${gradientId})" />
        <!-- Rain drops -->
        <g stroke="#38bdf8" stroke-width="3" stroke-linecap="round" class="${isStatic ? '' : 'rain-drip'}">
          <line x1="38" y1="62" x2="33" y2="74" />
          <line x1="52" y1="65" x2="47" y2="77" />
          <line x1="66" y1="62" x2="61" y2="74" />
        </g>
      `;
    } else if (condition === "hazy") {
      svg.innerHTML = `
        <defs>
          <linearGradient id="${gradientId}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#f59e0b" />
            <stop offset="100%" stop-color="#b45309" />
          </linearGradient>
        </defs>
        <!-- Sun peaking through fog -->
        <circle cx="50" cy="40" r="18" fill="url(#${gradientId})" opacity="0.8" />
        <!-- Horizontal haze lines -->
        <g stroke="var(--text-muted)" stroke-width="4" stroke-linecap="round" opacity="0.9" class="${isStatic ? '' : 'haze-slide'}">
          <line x1="20" y1="52" x2="80" y2="52" />
          <line x1="28" y1="62" x2="72" y2="62" />
          <line x1="15" y1="42" x2="60" y2="42" stroke-width="3" opacity="0.6" />
          <line x1="45" y1="72" x2="75" y2="72" stroke-width="3" />
        </g>
      `;
    }
  }

  function isNightHour() {
    const hr = new Date().getHours();
    return (hr < 5 || hr > 19); // 8pm - 5am is night
  }

  /* --------------------------------------------------------------------------
     9. Canvas Weather Effects Particles Overlay
     -------------------------------------------------------------------------- */
  let canvas, ctx;
  let particlesArray = [];
  let animationId = null;

  class Particle {
    constructor(type) {
      this.type = type; // 'rain', 'haze', 'star'
      this.reset();
    }

    reset() {
      this.x = Math.random() * canvas.width;
      
      if (this.type === 'rain') {
        this.y = Math.random() * -100;
        this.length = Math.random() * 20 + 15;
        this.speed = Math.random() * 8 + 12;
        this.weight = Math.random() * 2 + 1.5;
        this.angle = (state.windSpeed / 50) * 4; // drift based on wind speed
      } else if (this.type === 'haze') {
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 3 + 1;
        this.speedX = (Math.random() * 0.4 + 0.1) * (state.windDir > 180 ? -1 : 1);
        this.speedY = (Math.random() - 0.5) * 0.1;
        this.opacity = Math.random() * 0.3 + 0.1;
      } else if (this.type === 'star') {
        this.y = Math.random() * canvas.height * 0.7; // star density higher up
        this.size = Math.random() * 1.5 + 0.5;
        this.twinkleSpeed = Math.random() * 0.02 + 0.005;
        this.opacity = Math.random();
        this.glowDir = Math.random() > 0.5 ? 1 : -1;
      }
    }

    update() {
      if (this.type === 'rain') {
        this.y += this.speed;
        this.x += this.angle;
        if (this.y > canvas.height) {
          this.reset();
        }
      } else if (this.type === 'haze') {
        this.x += this.speedX;
        this.y += this.speedY;
        if (this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height) {
          this.reset();
        }
      } else if (this.type === 'star') {
        this.opacity += this.twinkleSpeed * this.glowDir;
        if (this.opacity > 1) {
          this.opacity = 1;
          this.glowDir = -1;
        } else if (this.opacity < 0.1) {
          this.opacity = 0.1;
          this.glowDir = 1;
        }
      }
    }

    draw() {
      if (this.type === 'rain') {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
        ctx.lineWidth = this.weight;
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x + this.angle, this.y + this.length);
        ctx.stroke();
      } else if (this.type === 'haze') {
        ctx.beginPath();
        ctx.fillStyle = `rgba(212, 163, 115, ${this.opacity})`;
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.type === 'star') {
        ctx.beginPath();
        ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`;
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function startCanvasOverlay() {
    canvas = document.getElementById('effectsCanvas');
    ctx = canvas.getContext('2d');

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    setupParticles();
    animateParticles();
  }

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function setupParticles() {
    particlesArray = [];
    if (state.animationIntensity === "low") return;

    let particleCount = 120;
    if (state.animationIntensity === "medium") particleCount = 50;

    const condition = state.weatherCondition;
    const isNight = isNightHour();

    if (condition === "rainy") {
      for (let i = 0; i < particleCount; i++) {
        particlesArray.push(new Particle('rain'));
      }
    } else if (condition === "hazy") {
      for (let i = 0; i < particleCount * 1.2; i++) {
        particlesArray.push(new Particle('haze'));
      }
    } else if (isNight) {
      // twinkles if clear night
      for (let i = 0; i < particleCount * 0.8; i++) {
        particlesArray.push(new Particle('star'));
      }
    }

    // Floating CSS SVG clouds injection
    renderCloudSVGs();
  }

  function animateParticles() {
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (state.animationIntensity !== "low") {
      particlesArray.forEach(p => {
        p.update();
        p.draw();
      });
    }

    animationId = requestAnimationFrame(animateParticles);
  }

  function restartCanvasOverlay() {
    if (!canvas || !ctx) return;
    if (animationId) cancelAnimationFrame(animationId);
    setupParticles();
    animateParticles();
  }

  function renderCloudSVGs() {
    const container = document.getElementById('cloudsOverlay');
    container.innerHTML = "";

    if (state.animationIntensity === "low" || (state.weatherCondition !== "cloudy" && state.weatherCondition !== "rainy")) {
      return;
    }

    const cloudCount = state.animationIntensity === "medium" ? 3 : 6;
    for (let i = 0; i < cloudCount; i++) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'floating-cloud');
      
      const width = Math.random() * 200 + 150;
      const opacity = Math.random() * 0.08 + 0.04;
      const top = Math.random() * 30 + 5; // top 5-35%
      
      // Speed inverse to width (larger move slower)
      const baseWindFactor = Math.max(2, state.windSpeed / 4);
      const duration = (300 / baseWindFactor) * (width / 150) + (Math.random() * 40);
      const delay = Math.random() * -120; // start off-screen already

      svg.style.width = `${width}px`;
      svg.style.height = `${width * 0.6}px`;
      svg.style.top = `${top}%`;
      svg.style.animationDuration = `${duration}s`;
      svg.style.animationDelay = `${delay}s`;
      svg.style.opacity = opacity;
      
      svg.setAttribute('viewBox', '0 0 100 60');
      svg.innerHTML = `<path d="M15 40a20 20 0 0 1 38-6 12 12 0 0 1 20 6h1c7 0 12 5 12 12s-5 12-12 12H15C7 64 2 59 2 51s5-11 13-11" />`;

      container.appendChild(svg);
    }
  }

  /* --------------------------------------------------------------------------
     10. 3-Way Auto Mode Theme Switcher
     -------------------------------------------------------------------------- */
  function updateThemeMode(theme) {
    document.body.classList.remove('theme-light', 'theme-dark');
    document.body.className = document.body.className.replace(/\bgrad-\S+/g, ''); // Clear old dynamic grads

    let currentTheme = theme;
    const now = new Date();
    const hour = now.getHours();

    if (theme === "auto") {
      currentTheme = (hour < 6 || hour >= 18) ? "dark" : "light";
    }

    if (currentTheme === "dark") {
      document.body.classList.add('theme-dark');
    } else {
      document.body.classList.add('theme-light');
    }

    // Apply specific gradient class depending on time & condition
    let gradClass = "grad-clear-day";
    const cond = state.weatherCondition;

    if (hour >= 5 && hour < 6) {
      gradClass = "grad-dawn";
    } else if (hour >= 17 && hour < 18) {
      gradClass = "grad-dusk";
    } else {
      const isNight = (hour < 5 || hour >= 18);
      if (cond === "clear") {
        gradClass = isNight ? "grad-clear-night" : "grad-clear-day";
      } else if (cond === "cloudy") {
        gradClass = isNight ? "grad-cloudy-night" : "grad-cloudy-day";
      } else if (cond === "rainy") {
        gradClass = isNight ? "grad-rainy-night" : "grad-rainy-day";
      } else if (cond === "hazy") {
        gradClass = isNight ? "grad-hazy-night" : "grad-hazy-day";
      }
    }

    document.body.classList.add(gradClass);
  }

  /* --------------------------------------------------------------------------
     11. Live Simulation Engine (Fluctuations)
     -------------------------------------------------------------------------- */
  function startSimulationEngine() {
    startCanvasOverlay();

    // Simulation tick every 6 seconds
    setInterval(() => {
      // 1. Core value random walk
      const profile = CITIES[state.currentCity];
      
      const tDelta = (Math.random() - 0.5) * 0.3; // max 0.15 deg change
      state.temp = Math.max(profile.baseTemp - 3, Math.min(profile.baseTemp + 3, state.temp + tDelta));

      const hDelta = Math.random() > 0.5 ? 1 : -1;
      state.humidity = Math.max(profile.baseHum - 10, Math.min(profile.baseHum + 10, state.humidity + hDelta));

      const pDelta = (Math.random() - 0.5) * 0.6;
      const oldPres = state.pressure;
      state.pressure = Math.round(Math.max(profile.basePres - 8, Math.min(profile.basePres + 8, state.pressure + pDelta)));
      if (state.pressure !== oldPres) {
        state.pressureTrend = state.pressure > oldPres ? "rising" : "falling";
      }

      const wDelta = (Math.random() - 0.5) * 2;
      state.windSpeed = Math.round(Math.max(profile.baseWind - 6, Math.min(profile.baseWind + 6, state.windSpeed + wDelta)));
      state.windGust = Math.round(state.windSpeed * (1.2 + Math.random() * 0.3));

      const dDelta = Math.round((Math.random() - 0.5) * 8);
      state.windDir = (state.windDir + dDelta + 360) % 360;

      const aDelta = Math.round((Math.random() - 0.5) * 4);
      state.aqi = Math.round(Math.max(profile.baseAqi - 15, Math.min(profile.baseAqi + 15, state.aqi + aDelta)));

      // 2. Recalculate related indices
      recalculateIndices();

      // 3. UI Update cascading
      updateUIElements();

    }, 6000);
  }

  /* --------------------------------------------------------------------------
     12. Share Postcard Image Exporter (Canvas Drawing)
     -------------------------------------------------------------------------- */
  function exportWeatherPostcard() {
    const canvas = document.getElementById('exportCanvas');
    const ctx = canvas.getContext('2d');

    // 1. Draw Background Gradient based on current theme/time
    let grad = ctx.createLinearGradient(0, 0, 1200, 630);
    const hour = new Date().getHours();
    const isNight = (hour < 5 || hour >= 18);

    if (state.weatherCondition === "clear") {
      if (isNight) {
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(1, '#020617');
      } else {
        grad.addColorStop(0, '#0ea5e9');
        grad.addColorStop(1, '#0284c7');
      }
    } else if (state.weatherCondition === "rainy") {
      grad.addColorStop(0, '#334155');
      grad.addColorStop(1, '#0f172a');
    } else if (state.weatherCondition === "hazy") {
      grad.addColorStop(0, '#b45309');
      grad.addColorStop(1, '#451a03');
    } else {
      // cloudy
      grad.addColorStop(0, '#475569');
      grad.addColorStop(1, '#1e293b');
    }

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 630);

    // DRAW DYNAMIC GLOWING BLOBS FOR VISUAL EXCELLENCE
    ctx.save();
    // Blob 1 (Top Left)
    let blob1 = ctx.createRadialGradient(350, 200, 20, 350, 200, 450);
    if (state.weatherCondition === "clear") {
      blob1.addColorStop(0, 'rgba(253, 224, 71, 0.35)'); // yellow sun glow
      blob1.addColorStop(1, 'rgba(253, 224, 71, 0)');
    } else if (state.weatherCondition === "rainy") {
      blob1.addColorStop(0, 'rgba(56, 189, 248, 0.3)'); // sky rain glow
      blob1.addColorStop(1, 'rgba(56, 189, 248, 0)');
    } else if (state.weatherCondition === "hazy") {
      blob1.addColorStop(0, 'rgba(251, 146, 60, 0.3)'); // dust orange glow
      blob1.addColorStop(1, 'rgba(251, 146, 60, 0)');
    } else {
      blob1.addColorStop(0, 'rgba(203, 213, 225, 0.25)'); // cloudy silver glow
      blob1.addColorStop(1, 'rgba(203, 213, 225, 0)');
    }
    ctx.fillStyle = blob1;
    ctx.beginPath();
    ctx.arc(350, 200, 450, 0, Math.PI * 2);
    ctx.fill();

    // Blob 2 (Bottom Right)
    let blob2 = ctx.createRadialGradient(900, 450, 20, 900, 450, 400);
    if (isNight) {
      blob2.addColorStop(0, 'rgba(129, 140, 248, 0.25)'); // deep indigo twilight
      blob2.addColorStop(1, 'rgba(129, 140, 248, 0)');
    } else {
      blob2.addColorStop(0, 'rgba(14, 165, 233, 0.25)'); // daylight cyan
      blob2.addColorStop(1, 'rgba(14, 165, 233, 0)');
    }
    ctx.fillStyle = blob2;
    ctx.beginPath();
    ctx.arc(900, 450, 400, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Draw frosted glass container outline
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 2;
    
    // Draw rounded rectangle card container inside export
    roundRect(ctx, 60, 60, 1080, 510, 24, true, true);
    ctx.restore();

    // DRAW LEFT COLOR ACCENT BAR
    ctx.save();
    let accentColor = "#60a5fa"; // blue default
    if (state.weatherCondition === "clear") {
      accentColor = isNight ? "#818cf8" : "#fbbf24"; // yellow/indigo
    } else if (state.weatherCondition === "rainy") {
      accentColor = "#38bdf8"; // sky rain
    } else if (state.weatherCondition === "hazy") {
      accentColor = "#fb923c"; // dust orange
    } else if (state.weatherCondition === "cloudy") {
      accentColor = "#94a3b8"; // grey-slate
    }
    ctx.fillStyle = accentColor;
    ctx.fillRect(80, 100, 6, 430);
    ctx.restore();

    // 3. Draw Branding Header
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 36px Poppins';
    ctx.fillText('MAUSAM', 120, 140);
    
    ctx.font = '500 16px Inter';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.fillText('LIVE CLIMATE SIMULATION POSTCARD', 120, 175);

    // 4. Draw Core Temperature Readouts
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 110px Poppins';
    const tempText = `${Math.round(convertTemp(state.temp))}°${state.unit}`;
    ctx.fillText(tempText, 120, 340);

    ctx.font = '600 32px Poppins';
    ctx.fillText(getConditionDisplayName(state.weatherCondition), 120, 400);

    ctx.font = '500 18px Inter';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillText(`Feels like: ${Math.round(convertTemp(state.feelsLike))}°${state.unit} (${state.comfortIndex})`, 120, 440);

    // 5. Draw Location
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 52px Poppins';
    ctx.textAlign = 'right';
    ctx.fillText(state.currentCity, 1080, 150);

    ctx.font = '500 20px Inter';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillText(CITIES[state.currentCity].region.toUpperCase(), 1080, 195);
    
    ctx.font = '400 16px Inter';
    ctx.fillText(state.lastUpdated.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), 1080, 230);

    // 6. Draw Grid Indicators (AQI, Humidity, Wind) inside small cards
    ctx.textAlign = 'left';
    ctx.save();
    
    // Mini AQI Card
    drawMiniExportCard(ctx, 600, 310, 220, 150, "AIR QUALITY INDEX", state.aqi.toString(), getAqiCategoryName(state.aqi));
    // Mini Metrics Card
    drawMiniExportCard(ctx, 840, 310, 220, 150, "WIND SPEED", `${state.windSpeed} km/h`, getWindCardinalDirection(state.windDir));
    
    // Draw Humidity bottom row
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    roundRect(ctx, 600, 480, 460, 45, 12, true, false);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 12px Inter';
    ctx.fillText(`HUMIDITY: ${state.humidity}%  |  PRESSURE: ${state.pressure} hPa  |  VISIBILITY: ${state.visibility} km  |  PRECIPITATION: ${state.precipitation} mm`, 612, 508);
    
    ctx.restore();

    // 7. Save file download anchor trigger
    const link = document.createElement('a');
    link.download = `mausam-${state.currentCity.toLowerCase()}-${state.lastUpdated.getTime()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  function drawMiniExportCard(ctx, x, y, w, h, title, bigVal, subtitle) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    roundRect(ctx, x, y, w, h, 16, true, true);
    
    // Text labels
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '700 11px Inter';
    ctx.fillText(title, x + 20, y + 30);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 48px Poppins';
    ctx.fillText(bigVal, x + 20, y + 90);

    if (title === "AIR QUALITY INDEX") {
      let aqiVal = parseInt(bigVal);
      let aqiColor = "#22c55e"; // Good
      if (aqiVal > 300) aqiColor = "#ef4444"; // Severe
      else if (aqiVal > 200) aqiColor = "#fb923c"; // Poor / Very Poor
      else if (aqiVal > 100) aqiColor = "#facc15"; // Moderate
      else if (aqiVal > 50) aqiColor = "#a3e635"; // Satisfactory

      // Draw Colored Capsule Pill Badge
      ctx.fillStyle = aqiColor;
      const textWidth = ctx.measureText(subtitle).width;
      roundRect(ctx, x + 20, y + 106, textWidth + 24, 26, 13, true, false);

      // Draw badge text in dark slate or white
      ctx.fillStyle = '#0f172a'; // dark text
      if (aqiVal > 200) ctx.fillStyle = '#ffffff'; // white text for higher values
      ctx.font = '700 11px Inter';
      ctx.fillText(subtitle, x + 32, y + 123);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.font = '600 14px Inter';
      ctx.fillText(subtitle, x + 20, y + 125);
    }
    ctx.restore();
  }

  function getAqiCategoryName(aqi) {
    if (aqi <= 50) return "Good";
    if (aqi <= 100) return "Satisfactory";
    if (aqi <= 200) return "Moderate";
    if (aqi <= 300) return "Poor";
    if (aqi <= 400) return "Very Poor";
    return "Severe";
  }

  // Rounded rectangle path drawer helper for canvas context
  function roundRect(ctx, x, y, width, height, radius, fill, stroke) {
    if (typeof radius === 'undefined') {
      radius = 5;
    }
    if (typeof radius === 'number') {
      radius = {tl: radius, tr: radius, bl: radius, br: radius};
    } else {
      var defaultRadius = {tl: 0, tr: 0, bl: 0, br: 0};
      for (var side in defaultRadius) {
        radius[side] = radius[side] || defaultRadius[side];
      }
    }
    ctx.beginPath();
    ctx.moveTo(x + radius.tl, y);
    ctx.lineTo(x + width - radius.tr, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius.tr);
    ctx.lineTo(x + width, y + height - radius.br);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius.br, y + height);
    ctx.lineTo(x + radius.bl, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius.bl);
    ctx.lineTo(x, y + radius.tl);
    ctx.quadraticCurveTo(x, y, x + radius.tl, y);
    ctx.closePath();
    if (fill) {
      ctx.fill();
    }
    if (stroke) {
      ctx.stroke();
    }
  }

})();
