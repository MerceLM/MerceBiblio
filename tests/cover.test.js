const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function createContext(fetchImpl = async () => ({ ok: true, json: async () => ({ items: [] }) })) {
    const context = vm.createContext({
        document: { addEventListener() {} },
        window: {},
        console,
        fetch: fetchImpl
    });
    for (const file of ['openLibrary.js', 'ui.js']) {
        vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8'), context);
    }
    return context;
}

function createImage() {
    return {
        src: '',
        removeAttribute(name) {
            if (name === 'src') this.src = '';
        }
    };
}

test('sets the referrer policy before requesting any cover', async () => {
    const context = createContext();
    const requests = [];
    const image = {
        removeAttribute() {},
        set src(value) {
            requests.push({ value, policy: this.referrerPolicy });
        }
    };
    context.loadBookCover(image, 'https://example.com/cover.jpg', '9788441443310', () => {});
    await image.onerror();
    assert.equal(requests.length, 2);
    assert.equal(requests[0].policy, 'no-referrer');
    assert.equal(requests[1].policy, 'no-referrer');
});

test('tries the saved cover, Casa del Libro, OpenLibrary and Google Books in order', async () => {
    const context = createContext(async () => ({
        ok: true,
        json: async () => ({ items: [{ volumeInfo: {} }, { volumeInfo: { imageLinks: { thumbnail: 'http://example.com/google.jpg' } } }] })
    }));
    const image = createImage();
    let missing = false;
    let loaded = false;
    context.loadBookCover(image, 'https://example.com/old.jpg', '978-84-414-4331-0', () => { missing = true; }, () => { loaded = true; });
    assert.equal(image.src, 'https://example.com/old.jpg');
    await image.onerror();
    assert.equal(image.src, 'https://imagessl0.casadellibro.com/a/l/t5/10/9788441443310.jpg');
    await image.onerror();
    assert.equal(image.src, 'https://covers.openlibrary.org/b/isbn/9788441443310-M.jpg?default=false');
    await image.onerror();
    assert.equal(image.src, 'https://example.com/google.jpg');
    image.onload();
    assert.equal(loaded, true);
    assert.equal(missing, false);
    await image.onerror();
    assert.equal(missing, true);
    assert.equal(image.src, '');
});

test('converts ISBN-10 including X and skips fallback for invalid ISBNs', async () => {
    const context = createContext(() => { throw new Error('unexpected request'); });
    assert.equal(context.getCoverIsbn('0-8044-2957-X'), '9780804429573');
    assert.equal(context.getCoverIsbn('invalid'), '');
    const image = createImage();
    let missing = false;
    context.loadBookCover(image, 'https://example.com/old.jpg', 'invalid', () => { missing = true; });
    await image.onerror();
    assert.equal(missing, true);
});

test('uses fallback when no original is provided and handles unavailable sources', async () => {
    const context = createContext();
    const image = createImage();
    let missing = false;
    context.loadBookCover(image, '', '9788441443310', () => { missing = true; });
    assert.match(image.src, /casadellibro/);
    await image.onerror();
    await image.onerror();
    assert.equal(missing, true);
});

test('ignores a pending lookup when the preview changes', async () => {
    let resolveFetch;
    const context = createContext(() => new Promise((resolve) => { resolveFetch = resolve; }));
    const image = createImage();
    let oldMissing = false;
    context.loadBookCover(image, '', '9788441443310', () => { oldMissing = true; });
    await image.onerror();
    const pending = image.onerror();
    context.loadBookCover(image, 'https://example.com/new.jpg', '', () => {});
    resolveFetch({ ok: true, json: async () => ({ items: [{ volumeInfo: { imageLinks: { thumbnail: 'https://example.com/old-google.jpg' } } }] }) });
    await pending;
    assert.equal(image.src, 'https://example.com/new.jpg');
    assert.equal(oldMissing, false);
});

test('stops trying sources for a card removed during a lookup', async () => {
    let resolveFetch;
    const context = createContext(() => new Promise((resolve) => { resolveFetch = resolve; }));
    const image = createImage();
    let missing = false;
    context.loadBookCover(image, '', '9788441443310', () => { missing = true; });
    await image.onerror();
    const pending = image.onerror();
    image.isConnected = false;
    resolveFetch({ ok: true, json: async () => ({ items: [{ volumeInfo: { imageLinks: { thumbnail: 'https://example.com/google.jpg' } } }] }) });
    await pending;
    assert.match(image.src, /openlibrary/);
    assert.equal(missing, false);
});

test('renders a placeholder after all sources fail', async () => {
    const context = createContext();
    const image = createImage();
    image.replaceWith = (replacement) => { image.replacement = replacement; };
    context.document.createElement = () => ({});
    const card = { querySelector: () => image };
    context.grid = { innerHTML: '', querySelectorAll: () => [card] };
    vm.runInContext('ui.booksGrid = grid', context);
    context.renderBooks([{ id: '1', titulo: 'Libro', autor: 'Autor', portada: '', isbn: '9788441443310' }]);
    assert.match(context.grid.innerHTML, /loading="lazy"/);
    assert.match(image.src, /casadellibro/);
    await image.onerror();
    await image.onerror();
    assert.equal(image.replacement.className, 'book-cover-placeholder');
    assert.equal(image.replacement.textContent, '📖');
});
