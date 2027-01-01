import { writeFile } from "node:fs/promises";

const token = process.env.INSTAGRAM_TOKEN;
if (!token) throw new Error("Set the INSTAGRAM_TOKEN repository secret.");

const url = new URL("https://graph.instagram.com/v27.0/me/media");
url.searchParams.set("fields", "media_type,shortcode,timestamp");
url.searchParams.set("limit", "50");

const videos = [];
while (videos.length < 3) {
    const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error(`Instagram API: HTTP ${response.status}`);

    const { data, paging } = await response.json();
    for (const post of data) {
        if (post.media_type !== "VIDEO") continue;
        if (typeof post.shortcode !== "string" || !/^[\w-]+$/.test(post.shortcode)) {
            throw new Error("Instagram returned an invalid video shortcode.");
        }
        videos.push(post);
    }

    if (videos.length >= 3 || !paging?.next) break;
    const after = paging.cursors?.after;
    if (!after || after === url.searchParams.get("after")) {
        throw new Error("Instagram returned an invalid page cursor.");
    }
    url.searchParams.set("after", after);
}

videos.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
const codes = videos.slice(0, 3).map((video) => video.shortcode);
await writeFile("instagram.json", JSON.stringify(codes, null, 4) + "\n");
