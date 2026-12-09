'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.php'), 'utf8');
assert.match(source, /class="pse-error-toasts" id="errorToasts"/);
const start = source.indexOf('      function toast(');
const end = source.indexOf('      function activeSwalTarget()', start);
assert(start >= 0 && end > start);

function createElement(tagName) {
  return {
    tagName, children: [], attributes: {}, listeners: {},
    append(...children) {
      for (const child of children) {
        if (typeof child === 'object') child.parent = this;
        this.children.push(child);
      }
    },
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(event, listener) { this.listeners[event] = listener; },
    remove() { this.parent.children = this.parent.children.filter(child => child !== this); }
  };
}
const stack = createElement('div');
const timed = [];
const ctx = vm.createContext({
  $: selector => { assert.equal(selector, '#errorToasts'); return stack; },
  document: {createElement},
  Swal: {fire: params => timed.push(params)}
});
vm.runInContext(source.slice(start, end), ctx);

const untrustedMessage = '<img src=x onerror=alert(1)>';
ctx.toast(untrustedMessage, 'danger');
ctx.toast('Second error', 'error');
const [first, second] = stack.children;
assert.equal(first.children[0].attributes.role, 'alert');
assert.equal(first.children[0].children[1], untrustedMessage); // appended as a text node
assert.equal(first.children[1].type, 'button');
assert.equal(first.children[1].textContent, '×');
assert.equal(first.children[1].attributes['aria-label'], 'Dismiss error');
assert.equal(timed.length, 0, 'Errors cannot be replaced by the timed notification popup.');

ctx.toast('Saved');
ctx.toast('Warning', 'warning');
ctx.toast('Information', 'info');
assert.deepEqual(timed.map(config => config.icon), ['success', 'warning', 'info']);
assert(timed.every(config => config.toast && config.position === 'bottom-end' &&
  config.timer === 4800 && config.timerProgressBar && !config.showConfirmButton));
assert.deepEqual(stack.children, [first, second]);

first.children[1].listeners.click();
assert.deepEqual(stack.children, [second]);
second.children[1].listeners.click();
assert.equal(stack.children.length, 0);
console.log('PASS: timed notifications, independently dismissible errors, and safe error text.');
