(() => {
    const locations = {
        hamilton: ["Hamilton, NY", 42.817, -75.54],
        japan: ["Kyoto, Japan", 35.0116, 135.7681],
        newYork: ["New York City", 40.7128, -74.006],
        austin: ["Austin, TX", 30.2672, -97.7431],
        blairstown: ["Blairstown, NJ", 40.9832, -74.9603],
        sausalito: ["Sausalito, CA", 37.8591, -122.4853],
        edinburgh: ["Edinburgh", 55.9533, -3.1883],
    };
    const weather = document.getElementById("weather");
    const place = document.getElementById("weather-place");
    const temperature = document.getElementById("temperature");
    const interval = 15 * 60 * 1000;
    let station, current, request, timer;

    function display() {
        const age = Date.now() - current?.time * 1000;
        const available = Number.isFinite(current?.temperature_2m) && age >= -interval && age < 3 * interval;
        const value = available ? Math.round(current.temperature_2m) + "°F" : "";
        const city = locations[station][0];
        place.textContent = city;
        temperature.textContent = value;
        weather.hidden = !available;
        weather.setAttribute("aria-label", city + " " + value + " · Weather by Open-Meteo");
        if (available) {
            const time = new Date(current.time * 1000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
            weather.title = city + " · " + value + " at " + time + " · Open-Meteo";
        }
    }

    async function update() {
        if (request || document.hidden) return;
        clearTimeout(timer);
        display();
        const remaining = current?.time * 1000 + interval - Date.now();
        if (remaining > 0 && remaining <= interval && !weather.hidden) {
            timer = setTimeout(update, remaining + 5000);
            return;
        }
        const [, latitude, longitude] = locations[station];
        const params = new URLSearchParams({
            latitude, longitude, current: "temperature_2m", temperature_unit: "fahrenheit", timeformat: "unixtime",
        });
        const controller = new AbortController();
        request = controller;
        const timeout = setTimeout(() => controller.abort(), 8000);
        try {
            const response = await fetch("https://api.open-meteo.com/v1/forecast?" + params, {
                signal: controller.signal, referrerPolicy: "no-referrer",
            });
            if (!response.ok) return;
            const data = await response.json();
            if (request !== controller || !Number.isFinite(data.current?.temperature_2m) || !Number.isFinite(data.current.time)) return;
            current = data.current;
            localStorage.setItem("workstation." + station, JSON.stringify(current));
        } catch {} finally {
            clearTimeout(timeout);
            if (request === controller) {
                request = null;
                display();
                timer = setTimeout(update, weather.hidden ? 60000 : interval);
            }
        }
    }

    function changeLocation() {
        const theme = document.documentElement.dataset.theme;
        const next = theme === "softWhite" ? "hamilton" : theme;
        if (next === station) return;
        request?.abort();
        clearTimeout(timer);
        request = null;
        station = next;
        current = null;
        try {
            current = JSON.parse(localStorage.getItem("workstation." + station));
        } catch {}
        display();
        update();
    }

    new MutationObserver(changeLocation).observe(document.documentElement, { attributeFilter: ["data-theme"] });
    window.addEventListener("online", update);
    document.addEventListener("visibilitychange", update);
    changeLocation();
})();
