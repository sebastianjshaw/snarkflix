'use strict';
/**
 * Shared logic for the Instagram cards and the weekly post: what goes on a card,
 * what the caption says and which review is next. No network access.
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const T = require('../../sf-templates.js');
const { stripTldrPrefix } = require('../../lib/strip-tldr.cjs');

const ROOT = path.join(__dirname, '..', '..');
const SITE = 'https://snarkflix.com';
/** Bump when the card design changes, so every card is drawn again. */
const CARD_DESIGN = 1;
/** Reviews with a higher id than this are new: they are posted before the backlog. */
const BACKLOG_MAX_ID = 60;
const SEED = 'snarkflix-instagram-v1';

const cardPath = (review) => `images/instagram/${review.id}.jpg`;
const manifestPath = path.join(ROOT, 'images', 'instagram', 'cards.json');

/** Instagram is prudish; the site keeps the word as written. */
const censor = (text) => String(text).replace(/fuck/gi, 'F*CK');

/** Changes whenever anything drawn on the card changes. */
function cardHash(review) {
    const image = fs.readFileSync(path.join(ROOT, review.imageUrl));
    return crypto.createHash('sha1')
        .update(JSON.stringify([CARD_DESIGN, review.title, review.releaseYear, review.category,
            review.aiScore, censor(review.tagline)]))
        .update(image)
        .digest('hex');
}

function hashtag(text) {
    const compact = String(text).normalize('NFD').replace(/[^A-Za-z0-9]+/g, '').toLowerCase();
    return compact ? `#${compact}` : '';
}

function truncate(text, max) {
    const t = String(text).replace(/\s+/g, ' ').trim();
    if (t.length <= max) return t;
    const slice = t.slice(0, max);
    const sentence = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('! '), slice.lastIndexOf('? '));
    if (sentence > max * 0.5) return slice.slice(0, sentence + 1);
    return `${slice.slice(0, slice.lastIndexOf(' ')).replace(/[,;:\s]+$/, '')}…`;
}

function quoteTagline(tagline) {
    return `“${censor(tagline).trim().replace(/^["“]+|["”]+$/g, '')}”`;
}

/** The summary without the site's "tldr:" lead-in. The tagline is already on the card. */
function plainSummary(summary) {
    const text = stripTldrPrefix(summary);
    return text.charAt(0).toUpperCase() + text.slice(1);
}

function buildCaption(review) {
    const notes = T.noteLabels(review);
    const title = T.titleNoYear(review.title).replace(/\bUnrated\b/i, '').trim();
    const tags = ['#snarkflix', '#filmreview', '#moviereview', hashtag(review.category), hashtag(title)]
        .filter((t, i, all) => t && t.length <= 30 && all.indexOf(t) === i);
    return censor([
        `${review.title}: ${review.aiScore}/100, ${T.bandFor(review.aiScore).label}`,
        truncate(plainSummary(review.aiSummary), 500),
        notes.length ? `Content warning: ${notes.join(', ').toLowerCase()}.` : '',
        `Full review: snarkflix.com/review/${review.id}`,
        tags.join(' ')
    ].filter(Boolean).join('\n\n'));
}

const emptyState = () => ({ version: 1, cycle: 1, posted: [], everPosted: [] });

/** Drops removed reviews and starts again once everything has been posted. */
function normalizeState(state, reviews) {
    const live = new Set(reviews.map((r) => r.id));
    const posted = state.posted.filter((id) => live.has(id));
    if (reviews.length && posted.length >= reviews.length) {
        return { ...state, cycle: state.cycle + 1, posted: [] };
    }
    return { ...state, posted };
}

const orderKey = (id) => crypto.createHash('sha1').update(`${SEED}:${id}`).digest('hex');

/**
 * What to try next, best first. New reviews that have never been posted go first
 * (oldest of them first); the rest follow a fixed shuffle, so adding a review
 * does not reorder the others. The same category is not posted twice in a row
 * unless nothing else is left.
 */
function pickNext(reviews, state) {
    const posted = new Set(state.posted);
    const everPosted = new Set(state.everPosted || state.posted);
    const isNew = (r) => r.id > BACKLOG_MAX_ID && !everPosted.has(r.id);
    const remaining = reviews.filter((r) => !posted.has(r.id)).sort((a, b) =>
        (isNew(b) - isNew(a)) ||
        (isNew(a) ? a.id - b.id : orderKey(a.id).localeCompare(orderKey(b.id))));
    const last = state.last && state.last.category;
    const fresh = remaining.filter(isNew);
    const backlog = remaining.filter((r) => !isNew(r));
    return [...fresh, ...backlog.filter((r) => r.category !== last), ...backlog.filter((r) => r.category === last)];
}

function recordPost(state, review, mediaId, postedAt) {
    return {
        ...state,
        posted: [...state.posted.filter((id) => id !== review.id), review.id],
        everPosted: [...new Set([...(state.everPosted || state.posted), review.id])],
        last: { id: review.id, category: review.category, mediaId, postedAt }
    };
}

module.exports = {
    ROOT, SITE, BACKLOG_MAX_ID, cardPath, manifestPath, cardHash, censor, buildCaption, quoteTagline,
    emptyState, normalizeState, pickNext, recordPost
};
