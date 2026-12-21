'use strict';

const _M = browser.i18n.getMessage,
    G_CONTEXTS = [
        'image',
        'video',
    ];

/**
 * @return {Object}
 */
const createSeparator = (i) => {
    return {
        id: 'separator-' + i,
        contexts: G_CONTEXTS,
        type: 'separator',
    };
};

browser.contextMenus?.create({
    id: 'left-90',
    contexts: G_CONTEXTS,
    title: _M('contextMenuTitle_rotate_left_90'),
});

browser.contextMenus?.create({
    id: 'left-180',
    contexts: G_CONTEXTS,
    title: _M('contextMenuTitle_rotate_left_180'),
});

browser.contextMenus?.create({
    id: 'right-90',
    contexts: G_CONTEXTS,
    title: _M('contextMenuTitle_rotate_right_90'),
});

browser.contextMenus?.create({
    id: 'right-180',
    contexts: G_CONTEXTS,
    title: _M('contextMenuTitle_rotate_right_180'),
});

browser.contextMenus?.create(createSeparator(1));

browser.contextMenus?.create({
    id: 'size-150',
    contexts: G_CONTEXTS,
    title: _M('contextMenuTitle_increase_size_150'),
});

browser.contextMenus?.create({
    id: 'size-50',
    contexts: G_CONTEXTS,
    title: _M('contextMenuTitle_decrease_size_50'),
});

browser.contextMenus?.create(createSeparator(2));

browser.contextMenus?.create({
    id: 'free-resize',
    contexts: G_CONTEXTS,
    title: _M('contextMenuTitle_free_resize'),
});

browser.contextMenus?.create({
    id: 'free-rotate',
    contexts: G_CONTEXTS,
    title: _M('contextMenuTitle_free_rotate'),
});

browser.contextMenus?.create(createSeparator(3));

/**
 * @param error {String}
 */
const onStorageError = (error) => {
    console.log(`Storage error: ${error}`);
};

browser.storage.local.get('raiseImageChecked').then(
    checked => {
        browser.contextMenus?.create({
            id: 'raise-image',
            contexts: G_CONTEXTS,
            title: _M('contextMenuTitle_raise_image'),
            type: 'checkbox',
            checked: checked.raiseImageChecked,
        });
    },
    onStorageError);

/**
 * Send the id of the image operation to the tab's listener.
 * @param info Not used.
 * @param tab Details about the tab where the click took place.
 */
browser.contextMenus?.onClicked.addListener(async (info, tab) => {
    const id = info.menuItemId;
    if (id.includes('raise-image')) {
        browser.storage.local.set({ raiseImageChecked: info.checked, });
    }
    else {
        try {
            await browser.scripting.executeScript({
                target: {
                    tabId: tab.id,
                    allFrames: true,
                },
                files: [ '/content_scripts/fix_image.js' ],
            });
            const raise = (await browser.storage.local.get('raiseImageChecked')).raiseImageChecked;
            browser.tabs.sendMessage(tab.id, {
                id: id,
                src: info.srcUrl,
                raiseImageChecked: raise,
            });
        }
        catch (error) {
            console.error(`Doing action ${id} failed: ${error}`);
        }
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
        await browser.scripting.executeScript({
            target: {
                tabId: res.id,
                allFrames: true,
            },
            files: [ '/content_scripts/fix_image.js' ],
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
        browser.contextMenus?.update('raise-image', {
            checked: changes.raiseImageChecked.newValue,
        });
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
