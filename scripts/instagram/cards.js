#!/usr/bin/env node
'use strict';
/**
 * Draws the Instagram card (1080×1350 JPEG) for each review into images/instagram/.
 * Only cards whose content changed are drawn. Needs ImageMagick (`magick`).
 *
 *   npm run cards                 draw new and changed cards
 *   npm run cards -- --force      draw them all
 *   npm run cards -- 61 55        draw just these ids
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const T = require('../../sf-templates.js');
const reviews = require('../../reviews-data.js');
const { ROOT, cardPath, manifestPath, cardHash, quoteTagline } = require('./lib.js');

const font = (name) => path.join(__dirname, 'fonts', `${name}.woff2`);
const INK = '#141210';
const CREAM = '#f3ece2';
const MUTED = '#b8afa3';
const ORANGE = '#ff7a45';
const TRACK = '#2e2923';

const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/%/g, '%%').replace(/^@/, '\\@');

/**
 * A wrapped text block at the largest size (from `max` down) that fits `height`.
 * Returns the magick arguments and the height the text really takes.
 */
function textBlock(text, { file, colour, width, height, max, x, y }) {
    const block = (size) => ['-background', 'none', '-fill', colour, '-font', font(file),
        '-pointsize', String(size), '-size', `${width}x`, '-gravity', 'NorthWest', `caption:${esc(text)}`];
    for (let size = max; size >= 24; size -= 2) {
        const used = Number(execFileSync('magick', [...block(size), '-format', '%h', 'info:'],
            { stdio: ['ignore', 'pipe', 'pipe'] }));
        if (used <= height) {
            return { used, args: ['(', ...block(size), ')', '-gravity', 'NorthWest', '-geometry', `+${x}+${y}`, '-composite'] };
        }
    }
    throw new Error(`Text does not fit on the card: ${text}`);
}

function line(text, { file, colour, size, x, y, gravity = 'NorthWest' }) {
    return ['-gravity', gravity, '-font', font(file), '-pointsize', String(size), '-fill', colour,
        '-annotate', `+${x}+${y}`, esc(text)];
}

function draw(review) {
    const out = path.join(ROOT, cardPath(review));
    const score = T.clampScore(review.aiScore);
    const band = T.bandFor(score).label;
    const cx = 152;
    const cy = 1230;
    const r = 70;
    const title = textBlock(T.titleNoYear(review.title),
        { file: 'fraunces-600', colour: CREAM, width: 952, height: 170, max: 76, x: 64, y: 770 });
    const taglineTop = 770 + title.used + 28;
    const tagline = textBlock(quoteTagline(review.tagline),
        { file: 'source-serif-400-italic', colour: MUTED, width: 930, height: 1136 - taglineTop, max: 48, x: 64, y: taglineTop });
    const args = [
        '-size', '1080x1350', `xc:${INK}`,
        // Header image, faded into the background at the bottom.
        '(', path.join(ROOT, review.imageUrl), '-resize', '1080x720^', '-gravity', 'center', '-extent', '1080x720',
        '(', '-size', '1080x200', `gradient:none-${INK}`, ')', '-gravity', 'South', '-composite', ')',
        '-gravity', 'NorthWest', '-geometry', '+0+0', '-composite',
        ...line(`${T.categoryLabel(review.category)} · ${review.releaseYear}`,
            { file: 'plex-600', colour: ORANGE, size: 30, x: 64, y: 724 }),
        ...title.args,
        ...tagline.args,
        // Score ring.
        '-fill', 'none', '-strokewidth', '14', '-stroke', TRACK, '-draw', `circle ${cx},${cy} ${cx + r},${cy}`,
        '-stroke', ORANGE, '-draw', `ellipse ${cx},${cy} ${r},${r} -90,${-90 + score * 3.6}`,
        '-stroke', 'none',
        // Centred on the ring: the canvas centre is (540, 675).
        ...line(String(score), { file: 'fraunces-600', colour: CREAM, size: 62, x: cx - 540, y: cy - 675, gravity: 'Center' }),
        ...line(band, { file: 'fraunces-600', colour: CREAM, size: 46, x: 252, y: 1184 }),
        ...line('SnarkAI score, out of 100', { file: 'plex-400', colour: MUTED, size: 26, x: 252, y: 1246 }),
        '(', path.join(ROOT, 'images/site-assets/brand-mark.webp'), '-resize', '76x76', ')',
        '-gravity', 'NorthWest', '-geometry', '+940+1164', '-composite',
        ...line('snarkflix.com', { file: 'plex-600', colour: CREAM, size: 26, x: 64, y: 1248, gravity: 'NorthEast' }),
        '-strip', '-interlace', 'none', '-quality', '88', out
    ];
    execFileSync('magick', args, { stdio: ['ignore', 'ignore', 'pipe'] });
}

function main() {
    const argv = process.argv.slice(2);
    const ids = argv.filter((a) => /^\d+$/.test(a)).map(Number);
    const force = argv.includes('--force');
    fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
    let manifest = {};
    try { manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')); } catch { /* first run */ }

    let drawn = 0;
    for (const review of reviews) {
        if (ids.length && !ids.includes(review.id)) continue;
        const hash = cardHash(review);
        const exists = fs.existsSync(path.join(ROOT, cardPath(review)));
        if (!force && !ids.length && exists && manifest[review.id] === hash) continue;
        draw(review);
        manifest[review.id] = hash;
        drawn += 1;
    }
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
    console.log(`Drew ${drawn} card(s).`);
}

main();
