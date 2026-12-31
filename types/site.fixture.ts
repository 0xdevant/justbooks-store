/** The same as states.fixture.ts, for the states of the site's own pages. */
import { fillsOf } from '../workers/search/books.js';
import { paymentNews } from '../workers/search/news.js';
import { note } from '../workers/search/refunds.js';
import { checkCode, sendCode } from '../workers/search/signin.js';
import { answerSold } from '../workers/search/sold.js';
import type { CopyEdit } from '../workers/search/market.js';
import { added, filled } from '../workers/search/states.js';
import BookList from '../site/book-list.js';
import ShelfScan from '../site/shelf-scan.js';

const { after, Ocr, on } = ShelfScan;
declare const env: any;

/* ---- a scan: what may happen, as EVENTS is held to it ---- */
after('view', { from: ['intro', 'busy', 'books', 'which', 'lost', 'strips'], to: 'busy' }, 'busy');
// @ts-expect-error one book is not turned into a shelf without a new photo
after('view', { from: ['which'], to: 'books' }, 'busy');
// @ts-expect-error no such page
after('view', { from: ['busy'], to: 'found' }, 'busy');
after('ocr', { from: ['offered', 'failed'], to: 'loading' }, 'offered');
// @ts-expect-error an engine nobody offered cannot be loaded
after('ocr', { from: ['absent'], to: 'loading' }, 'offered');
// @ts-expect-error one that works does not fail afterwards
after('ocr', { from: ['loading', 'ready'], to: 'failed' }, 'offered');
after('strip', { from: ['done'], to: 'pending' }, 'done');
// @ts-expect-error only a spine with a book is undone
after('strip', { from: ['skipped'], to: 'pending' }, 'done');
// @ts-expect-error it happens to something
after('strip', { from: [], to: 'done' }, 'done');
after('book', { from: ['saving', 'looking'], to: 'looking' }, 'saving'); // looked for again while it is saved
after('book', { from: ['looking'], to: 'unsaved' }, 'saving'); // and the saving fails after that
// @ts-expect-error a book still looked for cannot be saved
after('book', { from: ['', 'looking'], to: 'saving' }, 'saving');
after('cover', { from: ['ready', 'check'], to: 'saved' }, 'ready');
// @ts-expect-error a cover is not sent before anyone knows whose it is
after('cover', { from: ['look'], to: 'saved' }, 'ready');
// @ts-expect-error one with its ISBN is not read
after('cover', { from: ['ready'], to: 'check' }, 'ready');

/* ---- and saying that it did ---- */
Ocr.state = on('ocr', 'load', Ocr.state);
// @ts-expect-error no such state
Ocr.state = 'broken';
// @ts-expect-error a spine's state is not the engine's
Ocr.state = on('strip', 'take', 'pending');
// @ts-expect-error no such event
on('book', 'savd', '');
// @ts-expect-error nor for this
on('book', 'photo', '');
// @ts-expect-error nor such a state to be in
on('book', 'save', 'lost');
const saving: 'saving' = on('book', 'save', '');

/* ---- what a seller changes of a copy ---- */
const withdrawn: CopyEdit = { price: null, status: 'gone' };
// @ts-expect-error misspelt
const relisted: CopyEdit = { status: 'availble' };
// @ts-expect-error not theirs to set
const reserved: CopyEdit = { status: 'reserved' };

/* ---- signing in ---- */
const mail = await sendCode(env, '');
// @ts-expect-error a code that was not sent has no id
mail.id;
if (mail.sent) mail.id;
const typed = await checkCode(env, '', '');
// @ts-expect-error it may have expired
'left' in typed;
if (typed && 'left' in typed) {
  typed.left;
  // @ts-expect-error a wrong code signs nobody in
  typed.oobCode;
}
if (typed && 'oobCode' in typed) typed.email;

/* ---- what became of a refund ---- */
note(env, 'p1', { refund: 'rf_1', status: 'SETTLED' }, null, '');
note(env, 'p1', { refund: null, status: 'unknown' }, 'no answer', '');
// @ts-expect-error a word of ours, misspelt
note(env, 'p1', { refund: null, status: 'unkown' }, 'no answer', '');

/* ---- filling in what a book lacks ---- */
const [fill] = await fillsOf(env, {}, [], []);
filled(fill.line);
// @ts-expect-error a book the catalogue has is not added again
added(fill.line, 'community:1');

/* ---- an uploaded list ---- */
BookList.settled({ state: 'waiting', sent: true });
// @ts-expect-error a line the API never answers
BookList.settled({ state: 'sent' });
// @ts-expect-error only a waiting line says it was sent
BookList.settled({ state: 'new', sent: true });

/* ---- the Worker's helpers that take a state ---- */
paymentNews(env, 'buyer', '', 'p1', 'refunded', 'settled_at');
// @ts-expect-error an order's status is not a payment's
paymentNews(env, 'buyer', '', 'p1', 'cancelled', 'updated_at');
answerSold(env, 'u1', 'r1', [], 'keep', '');
// @ts-expect-error to ask is no answer
answerSold(env, 'u1', 'r1', [], 'ask', '');
