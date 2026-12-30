const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'openLibrary.js'), 'utf8');
const uiSource = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui.js'), 'utf8');
const isbn = '9788441443310';

function response(data, status = 200) {
    return { ok: status >= 200 && status < 300, status, json: async () => data };
}

function setup(routes) {
    const calls = [];
    const context = vm.createContext({
        console: { warn() {}, error() {}, log() {} },
        window: {},
        document: { addEventListener() {} },
        URLSearchParams,
        fetch: async (url) => {
            calls.push(url);
            const handler = routes.find(([pattern]) => url.includes(pattern));
            if (!handler) throw new Error(`Unexpected request: ${url}`);
            if (handler[1] instanceof Error) throw handler[1];
            return handler[1];
        }
    });
    vm.runInContext(source, context);
    vm.runInContext(uiSource, context);
    return { context, calls };
}

test('finds a book in Google Books when OpenLibrary has no edition', async () => {
    const { context } = setup([
        ['/isbn/', response(null, 404)],
        ['/api/books?', response({})],
        ['q=isbn:', response({ items: [{ volumeInfo: {
            title: 'Libro', authors: ['Autora'], description: 'Sinopsis', publishedDate: '2021-01-01',
            pageCount: 123, imageLinks: { thumbnail: 'http://example.com/cover.jpg' }
        } }] })]
    ]);
    const book = await context.searchBookByISBN(isbn);
    assert.equal(book.title, 'Libro');
    assert.equal(book.author, 'Autora');
    assert.equal(book.synopsis, 'Sinopsis');
    assert.equal(book.year, 2021);
    assert.equal(book.pages, '123');
    assert.equal(book.coverUrl, 'https://example.com/cover.jpg');
    assert.equal(book.workKey, '');
    assert.equal(book.unavailableSources.length, 0);
});

test('combines sources and accepts an ISBN-10 with X', async () => {
    const { context } = setup([
        ['/isbn/', response({ title: 'Título', works: [{ key: '/works/OL1W' }], covers: [12] })],
        ['/api/books?', response({ 'ISBN:080442957X': { authors: [{ name: 'Autora' }] } })],
        ['/works/OL1W.json', response({})],
        ['q=isbn:', response({ items: [{ volumeInfo: {
            industryIdentifiers: [{ type: 'ISBN_13', identifier: '9780804429573' }],
            title: 'Another title', description: 'Sinopsis', pageCount: 220
        } }] })]
    ]);
    const book = await context.searchBookByISBN('0-8044-2957-x');
    assert.equal(book.isbn, '080442957X');
    assert.equal(book.title, 'Título');
    assert.equal(book.author, 'Autora');
    assert.equal(book.synopsis, 'Sinopsis');
    assert.equal(book.pages, '220');
    assert.equal(book.coverUrl, 'https://covers.openlibrary.org/b/id/12-M.jpg');
});

test('uses a matching title and author for a synopsis, not a different book', async () => {
    const { context } = setup([
        ['/isbn/', response({ title: 'El libro', authors: [{ name: 'María Pérez' }] })],
        ['/api/books?', response({})],
        ['q=isbn:', response({ items: [] })],
        ['q=intitle', response({ items: [
            { volumeInfo: { title: 'Otro libro', authors: ['María Pérez'], description: 'Incorrecta' } },
            { volumeInfo: { title: 'El libro', authors: ['Otra autora'], description: 'Incorrecta' } },
            { volumeInfo: { title: 'El libro', authors: ['Maria Perez'], description: 'Correcta' } }
        ] })]
    ]);
    const book = await context.searchBookByISBN(isbn);
    assert.equal(book.synopsis, 'Correcta');
});

test('does not use a Google result with a different ISBN', async () => {
    const { context } = setup([
        ['/isbn/', response(null, 404)],
        ['/api/books?', response({})],
        ['q=isbn:', response({ items: [{ volumeInfo: {
            title: 'Otro libro', industryIdentifiers: [{ type: 'ISBN_13', identifier: '9781010624851' }]
        } }] })]
    ]);
    await assert.rejects(context.searchBookByISBN(isbn), /no encontrado/);
});

test('keeps partial data and reports a source outage without retrying it', async () => {
    const { context, calls } = setup([
        ['/isbn/', response({ title: 'Libro', authors: [{ name: 'Autora' }] })],
        ['/api/books?', response({})],
        ['q=isbn:', response({}, 429)],
        ['/search.json?', response({ docs: [] })]
    ]);
    const book = await context.searchBookByISBN(isbn);
    assert.equal(book.title, 'Libro');
    assert.equal(book.synopsis, '');
    assert.deepEqual(Array.from(book.unavailableSources), ['Google Books']);
    assert.equal(calls.filter((url) => url.includes('googleapis')).length, 1);
});

test('finds a synopsis in another matching OpenLibrary work when Google is unavailable', async () => {
    const { context } = setup([
        ['/isbn/', response({ title: 'Libro', authors: [{ name: 'Autora' }], works: [{ key: '/works/OL1W' }] })],
        ['/api/books?', response({})],
        ['q=isbn:', response({}, 429)],
        ['/works/OL1W.json', response({})],
        ['/search.json?', response({ docs: [
            { key: '/works/OL2W', title: 'Libro', author_name: ['Otra autora'] },
            { key: '/works/OL3W', title: 'Libro', author_name: ['Autora'] }
        ] })],
        ['/works/OL3W.json', response({ description: { value: 'Sinopsis alternativa' } })]
    ]);
    const book = await context.searchBookByISBN(isbn);
    assert.equal(book.synopsis, 'Sinopsis alternativa');
    assert.deepEqual(Array.from(book.unavailableSources), ['Google Books']);
});

test('reports an outage instead of claiming the ISBN was absent', async () => {
    const { context } = setup([
        ['/isbn/', response(null, 404)],
        ['/api/books?', response({})],
        ['q=isbn:', new Error('offline')]
    ]);
    await assert.rejects(context.searchBookByISBN(isbn), /alguna fuente no está disponible/);
});

test('preserves form values when the lookup does not return those fields', async () => {
    const { context } = setup([]);
    vm.runInContext(`
        ui.isbnInput = { value: '${isbn}' };
        ui.isbn = { value: '' };
        ui.title = { value: 'Título previo' };
        ui.author = { value: 'Autor previo' };
        ui.year = { value: '2000' };
        ui.pages = { value: '42' };
        ui.coverUrl = { value: 'https://example.com/cover.jpg' };
        ui.synopsis = { value: 'Sinopsis previa' };
        ui.openLibraryWorkKey = { value: '' };
        searchBookByISBN = async () => ({ isbn: '${isbn}', title: 'Título nuevo', unavailableSources: [] });
        showToast = () => {};
    `, context);
    await context.handleIsbnSearch();
    assert.equal(vm.runInContext('ui.title.value', context), 'Título nuevo');
    assert.equal(vm.runInContext('ui.author.value', context), 'Autor previo');
    assert.equal(vm.runInContext('ui.year.value', context), '2000');
    assert.equal(vm.runInContext('ui.pages.value', context), '42');
    assert.equal(vm.runInContext('ui.synopsis.value', context), 'Sinopsis previa');
    assert.equal(vm.runInContext('ui.coverUrl.value', context), 'https://example.com/cover.jpg');
});

test('does not overwrite the form if the ISBN changes while searching', async () => {
    const { context } = setup([]);
    vm.runInContext(`
        ui.isbnInput = { value: '${isbn}' };
        ui.title = { value: 'Título previo' };
        searchBookByISBN = () => new Promise((resolve) => { window.finishSearch = resolve; });
        showToast = () => {};
    `, context);
    const pending = context.handleIsbnSearch();
    vm.runInContext("ui.isbnInput.value = '9781010624851'; window.finishSearch({ title: 'Resultado anterior' });", context);
    await pending;
    assert.equal(vm.runInContext('ui.title.value', context), 'Título previo');
});
