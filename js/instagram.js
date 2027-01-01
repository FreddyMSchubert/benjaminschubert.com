const feed = document.querySelector(".instagram-feed");
const instagramOrigin = "https://www.instagram.com";

const minPlayerWidth = 328;

function sizePlayer(frame, width) {
    const playerWidth = Math.max(width, minPlayerWidth);
    const scale = width / playerWidth;
    // Reserve space for the preview and controls until Instagram reports the height.
    const height = Number(frame.dataset.height) || Math.ceil(playerWidth * 1.25 + 210);
    frame.style.width = `${playerWidth}px`;
    frame.style.height = `${height}px`;
    frame.style.transform = `scale(${scale})`;
    frame.parentElement.style.height = `${height * scale}px`;
}

const resizePlayers = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) {
        sizePlayer(target.firstElementChild, contentRect.width);
    }
});

window.addEventListener("message", (event) => {
    if (event.origin !== instagramOrigin || typeof event.data !== "string") return;
    const frame = Array.from(feed.querySelectorAll("iframe")).find(
        (item) => item.contentWindow === event.source,
    );
    if (!frame) return;

    let message;
    try {
        message = JSON.parse(event.data);
    } catch {
        return;
    }
    if (message?.type !== "MEASURE") return;
    const height = message.details?.height;
    if (Number.isFinite(height) && height > 0 && height < 3000) {
        frame.dataset.height = Math.ceil(height);
        sizePlayer(frame, frame.parentElement.getBoundingClientRect().width);
    }
});

try {
    const feedUrl = ["benjaminschubert.com", "www.benjaminschubert.com"].includes(location.hostname)
        ? "https://raw.githubusercontent.com/FreddyMSchubert/benjaminschubert.com/main/instagram.json"
        : "instagram.json";
    const response = await fetch(feedUrl, { cache: "no-cache" });
    if (!response.ok) throw new Error(`Instagram feed: HTTP ${response.status}`);

    const videos = await response.json();
    for (const [index, code] of videos.slice(0, 3).entries()) {
        if (typeof code !== "string" || !/^[\w-]+$/.test(code)) continue;

        const frame = document.createElement("iframe");
        frame.title = `Instagram video ${index + 1}`;
        frame.loading = "lazy";
        frame.allowFullscreen = true;
        const embed = feed.childElementCount === 0 ? "embed/captioned" : "embed";
        frame.src = `${instagramOrigin}/reel/${code}/${embed}/`;

        const card = document.createElement("div");
        card.append(frame);
        feed.append(card);
        resizePlayers.observe(card);
    }
} catch (error) {
    console.warn("Could not load Instagram videos.", error);
}
