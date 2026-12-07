const g_raiseImage = document.querySelector('#raise_image');

async function enableButton(button) {
    button.disabled = false;
    button.addEventListener('click', async () => {
        const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
        browser.tabs.sendMessage(tab.id, {
            fromBrowserAction: true,
            id: button.getAttribute('id'),
            raiseImageChecked: g_raiseImage.checked,
        });
        window.close();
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
