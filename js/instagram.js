const feed = document.querySelector(".instagram-feed");

try {
    const response = await fetch("instagram.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`Instagram feed: HTTP ${response.status}`);

    const videos = await response.json();
    for (const [index, code] of videos.slice(0, 3).entries()) {
        if (typeof code !== "string" || !/^[\w-]+$/.test(code)) continue;

        const frame = document.createElement("iframe");
        frame.title = `Instagram video ${index + 1}`;
        frame.loading = "lazy";
        frame.allowFullscreen = true;
        frame.src = `https://www.instagram.com/reel/${code}/embed/`;
        feed.append(frame);
    }
} catch (error) {
    console.warn("Could not load Instagram videos.", error);
}
