const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('shows the button after scrolling and returns focus and scroll to the top', () => {
    const listeners = {};
    const button = {
        hidden: true,
        addEventListener(type, handler) { listeners[type] = handler; }
    };
    const pageTop = { focus(options) { this.focusOptions = options; } };
    const window = {
        scrollY: 0,
        addEventListener(type, handler) { listeners[type] = handler; },
        scrollTo(options) { this.scrollOptions = options; }
    };
    const context = vm.createContext({
        document: { addEventListener() {} },
        window,
        console
    });
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'ui.js'), 'utf8'), context);
    context.button = button;
    context.pageTop = pageTop;
    vm.runInContext('ui.backToTopBtn = button; ui.pageTop = pageTop; bindEvents();', context);

    assert.equal(button.hidden, true);
    window.scrollY = 300;
    listeners.scroll();
    assert.equal(button.hidden, false);
    listeners.click();
    assert.equal(window.scrollOptions.top, 0);
    assert.equal(window.scrollOptions.behavior, 'auto');
    assert.equal(pageTop.focusOptions.preventScroll, true);
    window.scrollY = 0;
    listeners.scroll();
    assert.equal(button.hidden, true);
});
