const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function setup() {
    const context = vm.createContext({
        document: { addEventListener() {} },
        window: {},
        console
    });
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'ui.js'), 'utf8'), context);
    vm.runInContext(`
        ui.readYearFilter = { value: '', innerHTML: '' };
        ui.readYearsSummary = {
            innerHTML: '',
            buttons: [],
            querySelectorAll() { return this.buttons; },
            contains(button) { return this.buttons.includes(button); },
            addEventListener(type, handler) { this[type] = handler; }
        };
        ui.collectionFilter = { value: '', innerHTML: '' };
        ui.authorFilter = { value: '', innerHTML: '' };
        ui.statusFilter = { value: '' };
        ui.searchInput = { value: '' };
        renderBooks = (books) => { window.rendered = books.map((book) => book.titulo); };
        renderAlphabetNav = () => {};
    `, context);
    return context;
}

test('shows the reading date on cards only for read books with a date', () => {
    const context = setup();
    const book = { id: '1', titulo: 'Libro', autor: 'Ana', portada: 'cover.jpg', status: 'Leído', fechaLectura: '2024-01-05' };

    assert.match(context.renderBookCard(book), /Leído · 05\/01\/2024<\/span>/);
    assert.match(context.renderBookCard({ ...book, fechaLectura: '' }), />Leído<\/span>/);
    assert.doesNotMatch(context.renderBookCard({ ...book, status: 'Leyendo' }), /05\/01\/2024/);
    assert.doesNotMatch(context.renderBookCard({ ...book, status: 'Por leer' }), /05\/01\/2024/);
});

test('summarizes valid read dates across the entire library and filters by year', () => {
    const context = setup();
    context.updateBooksView([
        { titulo: 'A', autor: 'Ana', coleccion: 'Uno', status: 'Leído', fechaLectura: '2023-12-31' },
        { titulo: 'B', autor: 'Ana', coleccion: 'Uno', status: 'Leído', fechaLectura: '2024-01-01' },
        { titulo: 'C', autor: 'Bea', coleccion: 'Dos', status: 'Leído', fechaLectura: '2024-06-05' },
        { titulo: 'D', autor: 'Bea', status: 'Leído', fechaLectura: '' },
        { titulo: 'E', autor: 'Bea', status: 'Leído', fechaLectura: '2024-02-31' },
        { titulo: 'F', autor: 'Bea', status: 'Por leer', fechaLectura: '2024-01-01' }
    ]);

    let summary = vm.runInContext('ui.readYearsSummary.innerHTML', context);
    assert.match(summary, /aria-label="2 libros leídos en 2024"/);
    assert.match(summary, /aria-label="1 libro leído en 2023"/);
    assert.match(summary, /class="read-year-count" aria-hidden="true">2<\/span><span class="read-year-label" aria-hidden="true">2024<\/span>/);
    assert.ok(summary.indexOf('2023') < summary.indexOf('2024'));
    assert.match(vm.runInContext('ui.readYearFilter.innerHTML', context), /value="2024"/);
    assert.equal(context.getBookReadYear({ status: 'Leído', fechaLectura: '2024-02-31' }), '');

    vm.runInContext("ui.readYearFilter.value = '2024'; applyFiltersAndRender();", context);
    assert.deepEqual(Array.from(context.window.rendered), ['B', 'C']);
    vm.runInContext("ui.authorFilter.value = 'Ana'; applyFiltersAndRender();", context);
    assert.deepEqual(Array.from(context.window.rendered), ['B']);
    assert.equal(vm.runInContext('ui.readYearsSummary.innerHTML', context), summary);
    vm.runInContext("ui.statusFilter.value = 'Por leer'; applyFiltersAndRender();", context);
    assert.deepEqual(Array.from(context.window.rendered), []);
    vm.runInContext("ui.readYearFilter.value = ''; applyFiltersAndRender();", context);
    assert.deepEqual(Array.from(context.window.rendered), []);
    vm.runInContext("ui.statusFilter.value = ''; ui.authorFilter.value = ''; applyFiltersAndRender();", context);
    assert.equal(context.window.rendered.length, 6);
});

test('orders a selected year by reading date and restores author order when cleared', () => {
    const context = setup();
    context.updateBooksView([
        { titulo: 'Último', autor: 'Ana', status: 'Leído', fechaLectura: '2024-12-01' },
        { titulo: 'Mismo día B', autor: 'Bea', status: 'Leído', fechaLectura: '2024-02-01' },
        { titulo: 'Mismo día A', autor: 'Ana', status: 'Leído', fechaLectura: '2024-02-01' },
        { titulo: 'Primero', autor: 'Zoe', status: 'Leído', fechaLectura: '2024-01-02' },
        { titulo: 'Otro año', autor: 'Ana', status: 'Leído', fechaLectura: '2023-01-01' }
    ]);

    vm.runInContext("ui.readYearFilter.value = '2024'; applyFiltersAndRender();", context);
    assert.deepEqual(Array.from(context.window.rendered), ['Primero', 'Mismo día A', 'Mismo día B', 'Último']);
    vm.runInContext("ui.authorFilter.value = 'Ana'; applyFiltersAndRender();", context);
    assert.deepEqual(Array.from(context.window.rendered), ['Mismo día A', 'Último']);
    vm.runInContext("ui.authorFilter.value = ''; ui.readYearFilter.value = ''; applyFiltersAndRender();", context);
    assert.deepEqual(Array.from(context.window.rendered), ['Mismo día A', 'Otro año', 'Último', 'Mismo día B', 'Primero']);
});

test('year cards toggle the filter and stay synchronized with the dropdown', () => {
    const context = setup();
    context.updateBooksView([
        { titulo: 'A', autor: 'Ana', status: 'Leído', fechaLectura: '2023-01-01' },
        { titulo: 'B', autor: 'Bea', status: 'Leído', fechaLectura: '2024-01-01' }
    ]);
    assert.match(vm.runInContext('ui.readYearsSummary.innerHTML', context), /<button type="button" class="read-year-card" data-read-year="2024" aria-pressed="false"/);
    vm.runInContext(`
        ui.readYearsSummary.buttons = ['2023', '2024'].map((year) => ({
            dataset: { readYear: year },
            setAttribute(name, value) { this[name] = value; }
        }));
        [ui.readYearFilter, ui.collectionFilter, ui.authorFilter, ui.statusFilter, ui.searchInput]
            .forEach((element) => { element.addEventListener = () => {}; });
        bindEvents();
        window.clickYear = (year) => {
            const button = ui.readYearsSummary.buttons.find((item) => item.dataset.readYear === year);
            ui.readYearsSummary.click({ target: { closest: () => button } });
        };
    `, context);
    context.window.clickYear('2024');
    assert.equal(vm.runInContext('ui.readYearFilter.value', context), '2024');
    assert.deepEqual(Array.from(context.window.rendered), ['B']);
    assert.equal(vm.runInContext("ui.readYearsSummary.buttons[1]['aria-pressed']", context), 'true');
    vm.runInContext("ui.readYearFilter.value = '2023'; applyFiltersAndRender();", context);
    assert.deepEqual(Array.from(context.window.rendered), ['A']);
    assert.equal(vm.runInContext("ui.readYearsSummary.buttons[0]['aria-pressed']", context), 'true');
    assert.equal(vm.runInContext("ui.readYearsSummary.buttons[1]['aria-pressed']", context), 'false');
    context.window.clickYear('2023');
    assert.equal(vm.runInContext('ui.readYearFilter.value', context), '');
    assert.deepEqual(Array.from(context.window.rendered), ['A', 'B']);
});

test('updates years and retains or clears the selected year when books change', () => {
    const context = setup();
    const book = { titulo: 'A', autor: 'Ana', status: 'Leído', fechaLectura: '2024-12-31' };
    context.updateBooksView([book]);
    vm.runInContext("ui.readYearFilter.value = '2024'", context);
    context.updateBooksView([book, { titulo: 'B', autor: 'Bea', status: 'Leído', fechaLectura: '2023-01-01' }]);
    assert.equal(vm.runInContext('ui.readYearFilter.value', context), '2024');
    assert.deepEqual(Array.from(context.window.rendered), ['A']);
    context.updateBooksView([{ ...book, fechaLectura: '2025-01-01' }]);
    assert.equal(vm.runInContext('ui.readYearFilter.value', context), '');
    assert.match(vm.runInContext('ui.readYearsSummary.innerHTML', context), /aria-label="1 libro leído en 2025"/);
    context.updateBooksView([
        { ...book, fechaLectura: '2025-01-01' },
        { titulo: 'C', autor: 'Celia', status: 'Leído', fechaLectura: '2027-01-01' }
    ]);
    assert.match(vm.runInContext('ui.readYearsSummary.innerHTML', context), /aria-label="1 libro leído en 2027"/);
    assert.match(vm.runInContext('ui.readYearFilter.innerHTML', context), /value="2027"/);
    context.updateBooksView([]);
    assert.equal(vm.runInContext('ui.readYearsSummary.innerHTML', context), 'Sin fechas de lectura');
});
