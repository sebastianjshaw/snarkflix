const fs = require('fs');
const path = require('path');
const reviews = require('../reviews-data.js');
const lib = require('../scripts/instagram/lib.js');

const review = (id, category = 'action') => ({ id, category });

describe('Instagram cards', () => {
    test('every review has an up-to-date card (run `npm run cards`)', () => {
        const manifest = JSON.parse(fs.readFileSync(lib.manifestPath, 'utf8'));
        const stale = reviews
            .filter((r) => !fs.existsSync(path.join(lib.ROOT, lib.cardPath(r))) || manifest[r.id] !== lib.cardHash(r))
            .map((r) => r.id);
        expect(stale).toEqual([]);
    });
});

describe('Instagram captions', () => {
    test('every caption fits and links to the review', () => {
        for (const r of reviews) {
            const caption = lib.buildCaption(r);
            expect(caption.length).toBeLessThanOrEqual(2200);
            expect(caption).toContain(`snarkflix.com/review/${r.id}`);
        }
    });

    test('the f-word is asterisked on Instagram', () => {
        for (const r of reviews) {
            expect(lib.buildCaption(r)).not.toMatch(/fuck/i);
            expect(lib.quoteTagline(r.tagline)).not.toMatch(/fuck/i);
        }
    });

    test('content warnings are carried into the caption', () => {
        const flagged = reviews.find((r) => r.contentNotes);
        expect(lib.buildCaption(flagged)).toContain('Content warning:');
    });
});

describe('Instagram queue', () => {
    const list = [review(1), review(2), review(3, 'drama'), review(61, 'horror'), review(62, 'horror')];

    test('new reviews go first, oldest of them first', () => {
        expect(lib.pickNext(list, lib.emptyState()).slice(0, 2).map((r) => r.id)).toEqual([61, 62]);
    });

    test('a review published after the first cycle still jumps the queue', () => {
        const state = { ...lib.emptyState(), cycle: 3, everPosted: [1, 2, 3, 61] };
        expect(lib.pickNext(list, state)[0].id).toBe(62);
    });

    test('does not repeat the last category while another is waiting', () => {
        const state = { ...lib.emptyState(), posted: [61, 62], last: { category: 'action' } };
        expect(lib.pickNext(list, state)[0].id).toBe(3);
    });

    test('posts everything once, then starts a new cycle', () => {
        let state = lib.emptyState();
        const seen = [];
        for (let i = 0; i < list.length; i++) {
            const [next] = lib.pickNext(list, lib.normalizeState(state, list));
            seen.push(next.id);
            state = lib.recordPost(state, next, 'id', 'now');
        }
        expect(new Set(seen).size).toBe(list.length);
        expect(lib.normalizeState(state, list)).toMatchObject({ cycle: 2, posted: [] });
    });
});
