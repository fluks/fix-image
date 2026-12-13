'use strict';

const _M = browser.i18n.getMessage,
    g_contexts = [
        'image',
        'video',
    ];

let g_numSeparator = 1;
/**
 * @return {Object}
 */
const createSeparator = () => {
    return {
        id: 'separator' + g_numSeparator++,
        contexts: g_contexts,
        type: 'separator',
    };
};

browser.contextMenus?.create({
    id: 'left-90',
    contexts: g_contexts,
    title: _M('contextMenuTitle_rotate_left_90'),
});

browser.contextMenus?.create({
    id: 'left-180',
    contexts: g_contexts,
    title: _M('contextMenuTitle_rotate_left_180'),
});

browser.contextMenus?.create({
    id: 'right-90',
    contexts: g_contexts,
    title: _M('contextMenuTitle_rotate_right_90'),
});

browser.contextMenus?.create({
    id: 'right-180',
    contexts: g_contexts,
    title: _M('contextMenuTitle_rotate_right_180'),
});

browser.contextMenus?.create(createSeparator());

browser.contextMenus?.create({
    id: 'size-150',
    contexts: g_contexts,
    title: _M('contextMenuTitle_increase_size_150'),
});

browser.contextMenus?.create({
    id: 'size-50',
    contexts: g_contexts,
    title: _M('contextMenuTitle_decrease_size_50'),
});

browser.contextMenus?.create(createSeparator());

browser.contextMenus?.create({
    id: 'free-resize',
    contexts: g_contexts,
    title: _M('contextMenuTitle_free_resize'),
});

browser.contextMenus?.create({
    id: 'free-rotate',
    contexts: g_contexts,
    title: _M('contextMenuTitle_free_rotate'),
});

browser.contextMenus?.create(createSeparator());

/**
 * @param error {String}
 */
const onStorageError = (error) => {
    console.log(`Storage error: ${error}`);
};

let g_raiseImageChecked = true;
browser.storage.local.get('raiseImageChecked').then(
    checked => { g_raiseImageChecked = checked; },
    onStorageError);
browser.contextMenus?.create({
    id: 'raise-image',
    contexts: g_contexts,
    title: _M('contextMenuTitle_raise_image'),
    type: 'checkbox',
    checked: g_raiseImageChecked,
    onclick: () => {
        g_raiseImageChecked = !g_raiseImageChecked;
        browser.storage.local.set({ raiseImageChecked: g_raiseImageChecked })
            .then(onStorageError);
    },
});

/**
 * Send the id of the image operation to the tab's listener.
 * @param info Not used.
 * @param tab Details about the tab where the click took place.
 */
browser.contextMenus?.onClicked.addListener(async (info, tab) => {
    const id = info.menuItemId;
    if (id.includes('separator') || id.includes('raise-image'))
        return;

    try {
        await browser.tabs.executeScript(tab.id, {
            allFrames: true,
            file: '/content_scripts/fix_image.js',
            matchAboutBlank: true,
        });
        browser.tabs.sendMessage(tab.id, {
            id: id,
            src: info.srcUrl,
            raiseImageChecked: g_raiseImageChecked,
        });
    }
    catch (error) {
        console.error(`Doing action ${id} failed: ${error}`);
    }
});

/** Inject content script if browser action opened.
 * @function injectContentScript
 * @async
 */
async function injectContentScript() {
    try {
        const res = (await browser.tabs.query({
            active: true,
            currentWindow: true,
        }))[0];
        await browser.tabs.executeScript(res.id, {
            allFrames: true,
            file: '/content_scripts/fix_image.js',
            matchAboutBlank: true,
        });

        return true;
    }
    catch (error) {
        console.log(`Error injecting content script: ${error}`);
    }
}

/**
 * @function getPlatform
 * @async
 */
async function getPlatform() {
    try {
        const info = await browser.runtime.getBrowserInfo();
        if (/fennec/i.test(info.name)) {
            return { isAndroid: true, };
        }
        return { isAndroid: false, };
    }
    catch (error) {
        return { isAndroid: false, };
    }
}

/** @param changes {Object}
 * @function changeRaiseImage
 */
const changeRaiseImage = (changes) => {
    if ('raiseImageChecked' in changes) {
        g_raiseImageChecked = changes.raiseImageChecked.newValue;
        browser.contextMenus?.update('raise-image', { checked: g_raiseImageChecked, });
    }
};

browser.runtime.onMessage.addListener((message) => {
    if ('getPlatform' in message) {
        return getPlatform();
    }
    else if ('inject' in message) {
        return injectContentScript();
    }
});
browser.storage.onChanged.addListener(changeRaiseImage);
