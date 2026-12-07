const g_raiseImage = document.querySelector('#raise_image');

function enableButton(button) {
    button.disabled = false;
    button.addEventListener('click', () => {
        browser.runtime.sendMessage({
            fromBrowserAction: true,
            id: button.getAttribute('id'),
            raiseImageChecked: document.querySelector('#raise_image').checked,
        });
    });
}

async function injectContentScript() {
    const res = await browser.runtime.sendMessage({ inject: true, });
    Array.from(document.querySelectorAll('button')).forEach(b => enableButton(b));
}

function changeRaiseImage(e) {
    browser.storage.local.set({
        raiseImageChecked: e.target.checked,
    });
}

function localize() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
          el.textContent = browser.i18n.getMessage(el.dataset.i18n);
    });
}

function main() {
    localize();
    browser.storage.local.get('raiseImageChecked', (options) => {
        g_raiseImage.checked = options.raiseImageChecked;
    });
    injectContentScript();
    g_raiseImage.addEventListener('click', changeRaiseImage);
}

document.addEventListener('DOMContentLoaded', main);
