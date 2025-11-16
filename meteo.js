function buildUrl(cfg) {
    const base = 'https://api.open-meteo.com/v1/forecast';
    const params = new URLSearchParams({
        latitude: cfg.latitude,
        longitude: cfg.longitude,
        timezone: cfg.timezone || 'Europe/Paris',
        current: 'temperature_2m,weather_code,wind_speed_10m', // ← PAS d'espaces
        daily: 'temperature_2m_min,temperature_2m_max,sunrise,sunset', // ← PAS d'espaces
        wind_speed_unit: cfg.wind_speed_unit || 'kmh'
    });
    return `${base}?${params.toString()}`;
}

const WMO = {
    0: "Ciel clair",
    1: "Globalement clair",
    2: "Partiellement nuageux",
    3: "Couvert",
    45: "Brouillard",
    51: "Bruine légère",
    61: "Pluie faible",
    63: "Pluie",
    65: "Pluie forte",
    71: "Neige faible",
    80: "Averses faibles",
    81: "Averses",
    82: "Fortes averses",
    95: "Orage"
};

async function fetchWeather(cfg) {
    const url = buildUrl(cfg);
    const res = await fetch(url);
    if (!res.ok) throw new Error('Erreur API météo (' + res.status + ')');
    return res.json();
}

async function loadConfig() {
    const res = await fetch('conf.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('Impossible de charger conf.json');
    return res.json();
}

function fmtTime(iso) {
    const d = new Date(iso);
    return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

async function refreshOnce() {
    try {
        const cfg = await loadConfig();
        document.getElementById('city').textContent = `Météo – ${cfg.city}`;

        const data = await fetchWeather(cfg);

        // Température actuelle
        const t = Math.round(data.current.temperature_2m);
        document.getElementById('temp').textContent = t + '°C';

        // État du ciel
        const code = data.current.weather_code;
        document.getElementById('desc').textContent = WMO[code] || '—';

        // Vent (unités renvoyées par l’API)
        const unit = data.current_units?.wind_speed_10m || ' km/h';
        document.getElementById('wind').textContent =
            Math.round(data.current.wind_speed_10m) + unit;

        // Min/Max + lever/coucher (jour 0 = aujourd’hui)
        const d0 = 0;
        document.getElementById('tmin').textContent =
            Math.round(data.daily.temperature_2m_min[d0]) + '°C';
        document.getElementById('tmax').textContent =
            Math.round(data.daily.temperature_2m_max[d0]) + '°C';
        document.getElementById('sunrise').textContent = fmtTime(data.daily.sunrise[d0]);
        document.getElementById('sunset').textContent  = fmtTime(data.daily.sunset[d0]);

        // Horodatage unique
        const now = new Date();
        document.getElementById('updated').textContent =
            'Dernière mise à jour : ' + now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

        // (Optionnel) pour déboguer :
        // console.log('URL:', buildUrl(cfg));
        // console.log('Data:', data);

    } catch (e) {
        console.error(e);
        document.getElementById('temp').textContent = 'Erreur';
        document.getElementById('desc').textContent = '—';
        document.getElementById('wind').textContent = '—';
        document.getElementById('tmin').textContent = '—';
        document.getElementById('tmax').textContent = '—';
        document.getElementById('sunrise').textContent = '—';
        document.getElementById('sunset').textContent  = '—';
        document.getElementById('updated').textContent = 'Erreur de mise à jour';
    }
}

// Chargement initial + rafraîchissement toutes les heures
refreshOnce();
setInterval(refreshOnce, 60 * 60 * 1000);
