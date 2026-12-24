(() => {
    const locations = {
        hamilton: ["Colgate", 42.817, -75.54, "America/New_York"],
        japan: ["Kyoto, Japan", 35.0116, 135.7681, "Asia/Tokyo"],
        newYork: ["New York City", 40.7128, -74.006, "America/New_York"],
        austin: ["Austin, TX", 30.2672, -97.7431, "America/Chicago"],
        blairstown: ["Blairstown, NJ", 40.9832, -74.9603, "America/New_York"],
        sausalito: ["Sausalito, CA", 37.8591, -122.4853, "America/Los_Angeles"],
        stowe: ["Stowe, VT", 44.4656, -72.685, "America/New_York"],
        edinburgh: ["Edinburgh", 55.9533, -3.1883, "Europe/London"],
    };
    const weather = document.getElementById("weather");
    const place = document.getElementById("weather-place");
    const temperature = document.getElementById("temperature");
    const interval = 15 * 60 * 1000;
    const time = document.getElementById("time");
    let station, current, request, timer, clock, clockTimer;

    function tick() {
        clearTimeout(clockTimer);
        if (document.hidden) return;
        const now = new Date();
        time.textContent = clock.format(now);
        time.dateTime = now.toISOString();
        if (station === "edinburgh" || station === "stowe") {
            const parts = clock.formatToParts(now);
            const minutes = Number(parts.find(p => p.type === "minute").value);
            const hours = Number(parts.find(p => p.type === "hour").value);
            const face = document.querySelector(".terrain").style;
            face.setProperty("--minute-hand", minutes * 6 + "deg");
            face.setProperty("--hour-hand", hours * 30 + minutes / 2 + "deg");
        }
        time.title = locations[station][0] + " · " + now.toLocaleDateString("en-US", {
            timeZone: locations[station][3], weekday: "long", month: "long", day: "numeric",
        });
        clockTimer = setTimeout(tick, 60000 - Date.now() % 60000);
    }

    function display() {
        const age = Date.now() - current?.time * 1000;
        const available = Number.isFinite(current?.temperature_2m) && age >= -interval && age < 3 * interval;
        const value = available ? Math.round(current.temperature_2m) + "°F" : "";
        const city = locations[station][0];
        place.textContent = city;
        temperature.textContent = value;
        weather.title = available ? city + " · " + value + " at " + clock.format(current.time * 1000) + " · Open-Meteo" : city;
    }

    async function update() {
        if (request || document.hidden) return;
        clearTimeout(timer);
        display();
        const remaining = current?.time * 1000 + interval - Date.now();
        if (remaining > 0 && remaining <= interval && temperature.textContent) {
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
                timer = setTimeout(update, temperature.textContent ? interval : 60000);
            }
        }
    }

    function changeLocation() {
        const next = document.documentElement.dataset.theme;
        if (next === station) return;
        request?.abort();
        clearTimeout(timer);
        request = null;
        station = next;
        clock = new Intl.DateTimeFormat("en-US", {
            timeZone: locations[station][3], hour: "numeric", minute: "2-digit",
        });
        tick();
        current = null;
        try {
            current = JSON.parse(localStorage.getItem("workstation." + station));
        } catch {}
        display();
        update();
    }

    new MutationObserver(changeLocation).observe(document.documentElement, { attributeFilter: ["data-theme"] });
    window.addEventListener("online", update);
    document.addEventListener("visibilitychange", tick);
    document.addEventListener("visibilitychange", update);
    changeLocation();
})();
