import { writeFile } from "node:fs/promises";
import pinned from "../pinned.json" with { type: "json" };

const username = "bennyschubertpiano";
const videoLimit = 3;

function isShortcode(code) {
    return typeof code === "string" && /^[\w-]+$/.test(code);
}

async function getDuration(code) {
    const response = await fetch(`https://www.instagram.com/reel/${code}/embed/`, {
        signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Instagram embed /${code}: HTTP ${response.status}`);

    const html = await response.text();
    const match = html.match(/"contextJSON":\s*("(?:[^"\\]|\\.)*")/);
    if (!match) throw new Error(`Missing Instagram embed data for ${code}.`);

    const context = JSON.parse(match[1]);
    const media = JSON.parse(context).gql_data?.shortcode_media;
    if (media?.shortcode !== code || !Number.isFinite(media.video_duration) || media.video_duration <= 0) {
        throw new Error(`Invalid Instagram video duration for ${code}.`);
    }
    return media.video_duration;
}

const token = process.env.INSTAGRAM_TOKEN?.trim();

async function* listPages(path, fields) {
    const url = new URL(`https://graph.facebook.com/v27.0/${path}`);
    url.searchParams.set("fields", fields);
    url.searchParams.set("limit", "50");

    while (true) {
        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) {
            const { error } = (await response.json().catch(() => null)) ?? {};
            const details = [`Instagram API /${path}: HTTP ${response.status}`];
            if (Number.isInteger(error?.code)) details.push(`code ${error.code}`);
            if (Number.isInteger(error?.error_subcode)) details.push(`subcode ${error.error_subcode}`);
            throw new Error(details.join(", "));
        }

        const { data, paging } = await response.json();
        yield data;
        if (!paging?.next) return;
        const after = paging.cursors?.after;
        if (!after || after === url.searchParams.get("after")) {
            throw new Error("Instagram returned an invalid page cursor.");
        }
        url.searchParams.set("after", after);
    }
}

function isFeedVideo(post) {
    if (post.media_type !== "VIDEO") return false;
    if (post.media_product_type === "FEED") return true;
    return post.media_product_type === "REELS" && post.is_shared_to_feed === true;
}

async function* listPostedVideos() {
    if (!token) throw new Error("Set the INSTAGRAM_TOKEN repository secret.");
    if (/^Bearer\s/i.test(token) || /\s/.test(token)) {
        throw new Error("Store only the access token in INSTAGRAM_TOKEN. Remove the Bearer prefix and spaces.");
    }

    let accountId;
    for await (const accounts of listPages("me/assigned_instagram_accounts", "id,username")) {
        accountId = accounts.find((account) => account.username === username)?.id;
        if (accountId) break;
    }
    if (typeof accountId !== "string" || !/^\d+$/.test(accountId)) {
        throw new Error(`Check that Unified Login has access to @${username} with instagram_basic.`);
    }

    const fields = "media_type,media_product_type,is_shared_to_feed,shortcode,timestamp";
    for await (const posts of listPages(`${accountId}/media`, fields)) {
        posts.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
        for (const post of posts) {
            if (!isFeedVideo(post)) continue;
            if (!isShortcode(post.shortcode)) {
                throw new Error("Instagram returned an invalid video shortcode.");
            }
            yield post.shortcode;
        }
    }
}

async function* listCandidates() {
    const posted = listPostedVideos();
    const recent = new Set();
    for (const pin of new Set(pinned)) {
        // Keep newer videos while looking for an older pin across pages.
        while (!recent.has(pin)) {
            const { value, done } = await posted.next();
            if (done) break;
            recent.add(value);
        }
        if (recent.delete(pin)) yield pin;
        else console.warn(`Skipped pin ${pin}. Instagram did not list it as a feed video.`);
    }
    yield* recent;
    yield* posted;
}

if (!Array.isArray(pinned) || pinned.length > videoLimit || !pinned.every(isShortcode)) {
    throw new Error("Use a JSON array of up to three Instagram video shortcodes in pinned.json.");
}
const seen = new Set();
const durations = new Set();
const codes = [];
for await (const code of listCandidates()) {
    if (seen.has(code)) continue;
    seen.add(code);
    const duration = await getDuration(code);
    if (durations.has(duration)) continue;
    durations.add(duration);
    codes.push(code);
    if (codes.length === videoLimit) break;
}
if (!codes.length) throw new Error("Instagram returned no eligible feed videos. Check the media fields.");
await writeFile("instagram.json", JSON.stringify(codes, null, 4) + "\n");
