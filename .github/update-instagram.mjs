import { writeFile } from "node:fs/promises";

const token = process.env.INSTAGRAM_TOKEN?.trim();
if (!token) throw new Error("Set the INSTAGRAM_TOKEN repository secret.");
if (/^Bearer\s/i.test(token) || /\s/.test(token)) {
    throw new Error("Store only the access token in INSTAGRAM_TOKEN. Remove the Bearer prefix and spaces.");
}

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

const username = "bennyschubertpiano";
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

const videos = [];
for await (const post of listItems(`${accountId}/media`, "media_type,shortcode,timestamp")) {
    if (post.media_type !== "VIDEO") continue;
    if (typeof post.shortcode !== "string" || !/^[\w-]+$/.test(post.shortcode)) {
        throw new Error("Instagram returned an invalid video shortcode.");
    }
    videos.push(post);
    if (videos.length === 3) break;
}

videos.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
const codes = videos.slice(0, 3).map((video) => video.shortcode);
await writeFile("instagram.json", JSON.stringify(codes, null, 4) + "\n");
