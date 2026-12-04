function enableButton(button) {
    button.disabled = false;
    button.addEventListener('click', () => {
        browser.runtime.sendMessage({
            id: button.getAttribute('id'),
            raiseImageChecked: document.querySelector('#raise_image').checked,
        });
    });
}

async function injectContentScript() {
    const res = await browser.runtime.sendMessage({ inject: true, });
    Array.from(document.querySelectorAll('button')).forEach(b => enableButton(b));
}

document.addEventListener('', injectContentScript);
