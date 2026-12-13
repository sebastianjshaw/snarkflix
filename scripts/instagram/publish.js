#!/usr/bin/env node
'use strict';
/**
 * Posts the next review card to Instagram. Plain Node 20, no dependencies.
 * Setup and scheduling: docs/instagram-autopost.md
 *
 *   node scripts/instagram/publish.js                  show the next post; posts nothing
 *   node scripts/instagram/publish.js --preview 10     show the next 10
 *   node scripts/instagram/publish.js --post --state path/to/state.json
 *                                                      really post (needs INSTAGRAM_USER_ID
 *                                                      and INSTAGRAM_ACCESS_TOKEN)
 */
const fs = require('fs');
const path = require('path');
const reviews = require('../../reviews-data.js');
const { SITE, cardPath, censor, buildCaption, emptyState, normalizeState, pickNext, recordPost } = require('./lib.js');

const GRAPH_VERSION = process.env.INSTAGRAM_GRAPH_VERSION || 'v23.0';
const MAX_TRIES = 5;

function parseArgs(argv) {
    const value = (flag) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : undefined);
    return {
        post: argv.includes('--post'),
        preview: Number(value('--preview')) || 0,
        statePath: path.resolve(value('--state') || '.instagram-state.json')
    };
}

function loadState(statePath) {
    let raw;
    try {
        raw = fs.readFileSync(statePath, 'utf8');
    } catch (e) {
        if (e.code === 'ENOENT') return emptyState();
        throw e;
    }
    const state = JSON.parse(raw);
    // A damaged file must stop the run: starting over would repost old reviews.
    if (state.version !== 1 || !Array.isArray(state.posted)) throw new Error(`Unreadable state file ${statePath}`);
    return state;
}

function saveState(statePath, state) {
    fs.mkdirSync(path.dirname(statePath), { recursive: true });
    fs.writeFileSync(statePath, JSON.stringify(state, null, 2) + '\n');
}

/** The review page and its card must both be live before posting. */
async function checkLive(review) {
    const get = (url) => fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
    const page = await get(`${SITE}/review/${review.id}`);
    if (page.status !== 200) return `page returned ${page.status}`;
    const image = await get(`${SITE}/${cardPath(review)}`);
    if (image.status !== 200) return `card returned ${image.status}`;
    const type = image.headers.get('content-type') || '';
    return /image\/jpe?g/i.test(type) ? null : `card is ${type || 'an unknown type'}`;
}

async function graph(method, endpoint, params, token) {
    const url = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/${endpoint}`);
    const body = new URLSearchParams({ ...params, access_token: token });
    const options = { method, signal: AbortSignal.timeout(60000) };
    if (method === 'GET') body.forEach((v, k) => url.searchParams.set(k, v));
    else options.body = body;
    const json = await (await fetch(url, options)).json();
    if (json.error) throw new Error(`Instagram API error ${json.error.code}: ${json.error.message}`);
    return json;
}

async function publish(review, caption, userId, token) {
    const container = await graph('POST', `${userId}/media`, {
        image_url: `${SITE}/${cardPath(review)}`,
        caption,
        alt_text: censor(`${review.title}: SnarkAI score ${review.aiScore} out of 100. ${review.tagline}`).slice(0, 1000)
    }, token);
    for (let i = 0; ; i++) {
        const { status_code: status } = await graph('GET', container.id, { fields: 'status_code' }, token);
        if (status === 'FINISHED') break;
        if (status === 'ERROR' || status === 'EXPIRED' || i === 11) throw new Error(`Instagram container ${status}`);
        await new Promise((r) => setTimeout(r, 5000));
    }
    return (await graph('POST', `${userId}/media_publish`, { creation_id: container.id }, token)).id;
}

const describe = (review, caption) => `Card: ${cardPath(review)}\n${caption.replace(/^/gm, '  ')}`;

async function main() {
    const args = parseArgs(process.argv.slice(2));
    let state = normalizeState(loadState(args.statePath), reviews);
    console.log(`Cycle ${state.cycle}: ${state.posted.length} of ${reviews.length} posted.\n`);

    if (args.preview) {
        for (let n = 1; n <= args.preview; n++) {
            state = normalizeState(state, reviews);
            const [review] = pickNext(reviews, state);
            console.log(`--- Post ${n} ---\n${describe(review, buildCaption(review))}\n`);
            state = recordPost(state, review, 'preview', new Date().toISOString());
        }
        return;
    }

    const { INSTAGRAM_USER_ID: userId, INSTAGRAM_ACCESS_TOKEN: token } = process.env;
    if (args.post && !(userId && token)) throw new Error('INSTAGRAM_USER_ID and INSTAGRAM_ACCESS_TOKEN must be set.');

    for (const review of pickNext(reviews, state).slice(0, MAX_TRIES)) {
        const problem = await checkLive(review);
        if (problem) {
            console.log(`Skipping review ${review.id}: ${problem}`);
            continue;
        }
        const caption = buildCaption(review);
        console.log(describe(review, caption));
        if (!args.post) {
            console.log('\nDry run: nothing posted.');
            return;
        }
        const mediaId = await publish(review, caption, userId.trim(), token.trim());
        saveState(args.statePath, recordPost(state, review, mediaId, new Date().toISOString()));
        console.log(`\nPosted. Instagram media id ${mediaId}.`);
        return;
    }
    throw new Error('None of the next reviews is live on the site.');
}

main().catch((e) => {
    console.error(`Error: ${e.message}`);
    process.exit(1);
});
