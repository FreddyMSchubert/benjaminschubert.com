import { writeFile } from "node:fs/promises";
import pinned from "../pinned.json" with { type: "json" };

const username = "bennyschubertpiano";
const videoLimit = 3;

function isShortcode(code) {
    return typeof code === "string" && /^[\w-]+$/.test(code);
}

const token = process.env.INSTAGRAM_TOKEN?.trim();

async function* listItems(path, fields) {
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
        yield* data;
        if (!paging?.next) return;
        const after = paging.cursors?.after;
        if (!after || after === url.searchParams.get("after")) {
            throw new Error("Instagram returned an invalid page cursor.");
        }
        url.searchParams.set("after", after);
    }
}

async function getLatestVideos(pins) {
    if (!token) throw new Error("Set the INSTAGRAM_TOKEN repository secret.");
    if (/^Bearer\s/i.test(token) || /\s/.test(token)) {
        throw new Error("Store only the access token in INSTAGRAM_TOKEN. Remove the Bearer prefix and spaces.");
    }

    let accountId;
    for await (const account of listItems("me/assigned_instagram_accounts", "id,username")) {
        if (account.username === username) {
            accountId = account.id;
            break;
        }
    }
    if (typeof accountId !== "string" || !/^\d+$/.test(accountId)) {
        throw new Error(`Check that Unified Login has access to @${username} with instagram_basic.`);
    }

    const videos = new Map();
    for await (const post of listItems(`${accountId}/media`, "media_type,shortcode,timestamp")) {
        if (post.media_type !== "VIDEO" || pins.has(post.shortcode)) continue;
        if (!isShortcode(post.shortcode)) {
            throw new Error("Instagram returned an invalid video shortcode.");
        }
        videos.set(post.shortcode, post);
        if (pins.size + videos.size === videoLimit) break;
    }

    return [...videos.values()]
        .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
        .map((video) => video.shortcode);
}

if (!Array.isArray(pinned) || pinned.length > videoLimit || !pinned.every(isShortcode)) {
    throw new Error("Use a JSON array of up to three Instagram video shortcodes in pinned.json.");
}
const pins = new Set(pinned);
const latest = pins.size < videoLimit ? await getLatestVideos(pins) : [];
const codes = [...pins, ...latest];
await writeFile("instagram.json", JSON.stringify(codes, null, 4) + "\n");
