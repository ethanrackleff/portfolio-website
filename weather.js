(() => {
    const weather = document.getElementById("weather");
    const temperature = document.getElementById("temperature");
    const url = "https://api.open-meteo.com/v1/forecast?latitude=30.2672&longitude=-97.7431&current=temperature_2m&temperature_unit=fahrenheit&timeformat=unixtime";
    const key = "workstation.austin";
    const interval = 15 * 60 * 1000;
    let current;
    let pending = false;
    let timer;

    try {
        current = JSON.parse(localStorage.getItem(key));
    } catch {}

    function display() {
        const age = Date.now() - current?.time * 1000;
        const available = Number.isFinite(current?.temperature_2m) && age >= -interval && age < 3 * interval;
        const value = available ? Math.round(current.temperature_2m) + "°F" : "";
        temperature.textContent = value;
        weather.hidden = !available;
        weather.setAttribute("aria-label", "Austin, TX " + value + " · Weather by Open-Meteo");
        if (available) {
            const time = new Date(current.time * 1000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
            weather.title = "Austin, TX · " + value + " at " + time + " · Open-Meteo";
        }
    }

    async function update() {
        if (pending || document.hidden) return;
        clearTimeout(timer);
        display();
        const remaining = current?.time * 1000 + interval - Date.now();
        if (remaining > 0 && remaining <= interval && !weather.hidden) {
            timer = setTimeout(update, remaining + 5000);
            return;
        }
        pending = true;
        try {
            const response = await fetch(url, { signal: AbortSignal.timeout(8000), referrerPolicy: "no-referrer" });
            if (!response.ok) return;
            const data = await response.json();
            if (!Number.isFinite(data.current?.temperature_2m) || !Number.isFinite(data.current.time)) return;
            current = data.current;
            localStorage.setItem(key, JSON.stringify(current));
        } catch {} finally {
            pending = false;
            display();
            timer = setTimeout(update, weather.hidden ? 60000 : interval);
        }
    }

    window.addEventListener("online", update);
    document.addEventListener("visibilitychange", update);
    update();
})();
