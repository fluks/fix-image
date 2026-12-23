'use strict';

(async function() {
if (window.fixImageLoaded) {
    return;
}
window.fixImageLoaded = true;

const isAndroid = async () => {
    const res = await browser.runtime.sendMessage({ getPlatform: true, });

    return res.isAndroid;
};

const g_fixableElements = [ 'img', 'video', 'svg', 'canvas', 'picture', ],
    G_IS_ANDROID = await isAndroid();
let g_lastClickedImage = null;

/**
 * @param transform {String}
 * @return {String}
 */
const newTransform = (transform, rotation) => {
    if (!transform)
        return `rotate(${rotation}deg)`;

    const match = transform.match(/rotate\( *(-?[.0-9]+) *(\w*) *\)/);
    if (!match)
        return `${transform} rotate(${rotation}deg)`;

    let value = parseFloat(match[1]);
    const unit = match[2];
    switch (unit) {
        case 'deg':
            rotation = (value + rotation) % 360;
            break;
        case 'rad':
            if (value < 0)
                value += 2 * Math.PI;
            rotation = (value * 180 / Math.PI + rotation) % 360;
            break;
        case 'grad':
            rotation = (value * (9/10) + rotation) % 360;
            break;
        case 'turn':
            rotation = (value * 360 + rotation) % 360;
            break;
        default:
            console.log(`Invalid measure unit in rotate(): ${match[2]}`);
    }
    rotation = Math.round(rotation);
    transform = transform.replace(/rotate\([^)]*\)/, `rotate(${rotation}deg)`);

    return transform;
};

/**
 * @param message
 */
const doOperationOnImage = (message) => {
    const transform = g_lastClickedImage.style.transform;
    switch (message.id) {
        case 'size-150':
            g_lastClickedImage.width *= 1.5;
            g_lastClickedImage.height *= 1.5;
            break;
        case 'size-50':
            g_lastClickedImage.width *= 0.5;
            g_lastClickedImage.height *= 0.5;
            break;
        case 'left-90':
            g_lastClickedImage.style.setProperty('transform', newTransform(transform, -90), 'important');
            break;
        case 'left-180':
            g_lastClickedImage.style.setProperty('transform', newTransform(transform, -180), 'important');
            break;
        case 'right-90':
            g_lastClickedImage.style.setProperty('transform', newTransform(transform, 90), 'important');
            break;
        case 'right-180':
            g_lastClickedImage.style.setProperty('transform', newTransform(transform, 180), 'important');
            break;
        default: console.log(`No such operation: ${message.id}`);
    }

    g_lastClickedImage = null;
};

/** This click handler does nothing to prevent normal browser action when mouse
 * button is released on a media file, such as following a link on free rotating
 * or resizing.
 * @param e {MouseEvent}
 * @function listenForNextClick
 */
const listenForNextClick = (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
};

/**
 * @param e
 */
const startResizing = (e) => {
    e.preventDefault();
    g_lastClickedImage.removeEventListener(G_IS_ANDROID ? 'touchstart' : 'mousedown', startResizing);

    e.target.addEventListener('click', listenForNextClick, { capture: true, once: true, });

    const _e = G_IS_ANDROID ? e.touches[0] : e;
    const oldX = _e.clientX,
          oldWidth = g_lastClickedImage.width,
          oldHeight = g_lastClickedImage.height;
    
    const resize = (ev) => {
        ev.preventDefault();
        const _ev = G_IS_ANDROID ? ev.touches[0] : ev;
        g_lastClickedImage.width = _ev.clientX - oldX;
        g_lastClickedImage.height = (_ev.clientX - oldX) / oldWidth * oldHeight;
    };

    const stopResizing = () => {
        document.removeEventListener(G_IS_ANDROID ? 'touchmove' : 'mousemove', resize);
        document.removeEventListener(G_IS_ANDROID ? 'touchend' : 'mouseup', stopResizing);
        if (G_IS_ANDROID) {
            document.removeEventListener('touchcancel', stopResizing);
        }
        g_lastClickedImage.style.cursor = 'default';
        g_lastClickedImage = null;
    };

    document.addEventListener(G_IS_ANDROID ? 'touchmove' : 'mousemove', resize, { passive: false, });
    document.addEventListener(G_IS_ANDROID ? 'touchend' : 'mouseup', stopResizing);
    if (G_IS_ANDROID) {
        document.addEventListener('touchcancel', stopResizing);
    }
};

/**
 */
const freelyResizeImage = () => {
    g_lastClickedImage.style.cursor = 'nwse-resize';
    g_lastClickedImage.addEventListener(G_IS_ANDROID ? 'touchstart' : 'mousedown', startResizing, { passive: false, });
};

/**
 * @param {Integer} newX
 * @param {Integer} newY
 * @param {Integer} oldX
 * @param {Integer} oldY
 * @return {Integer}
 */
const mouseAngle = (newX, newY, oldX, oldY) => {
    const rads = Math.atan2(newY - oldY, newX - oldX);
    let angle = (rads * 180 / Math.PI) % 360;
    if (angle < 0)
        angle += 360;

    return angle;
};

/**
 * @param e
 */
const startRotating = (e) => {
    e.preventDefault();
    g_lastClickedImage.removeEventListener(G_IS_ANDROID ? 'touchstart' : 'mousedown', startRotating);

    e.target.addEventListener('click', listenForNextClick, { capture: true, once: true, });

    const _e = G_IS_ANDROID ? e.touches[0] : e;
    const oldX = _e.clientX,
          oldY = _e.clientY;

    const rotate = (ev) => {
        ev.preventDefault();
        const _ev = G_IS_ANDROID ? ev.touches[0] : ev;
        const angle = mouseAngle(_ev.clientX, _ev.clientY, oldX, oldY);
        g_lastClickedImage.style.setProperty('transform', `rotate(${angle}deg)`, 'important');
    };

    const stopRotating = () => {
        document.removeEventListener(G_IS_ANDROID ? 'touchmove' : 'mousemove', rotate);
        document.removeEventListener(G_IS_ANDROID ? 'touchend' : 'mouseup', stopRotating);
        if (G_IS_ANDROID)
            document.removeEventListener('touchcancel', stopRotating);
        g_lastClickedImage.style.cursor = 'default';
        g_lastClickedImage = null;
    };

    document.addEventListener(G_IS_ANDROID ? 'touchmove' : 'mousemove', rotate, { passive: false, });
    document.addEventListener(G_IS_ANDROID ? 'touchend' : 'mouseup', stopRotating);
    if (G_IS_ANDROID) {
        document.addEventListener('touchcancel', stopRotating);
    }
};

/**
 */
const freelyRotateImage = () => {
    const cursorUrl = browser.runtime.getURL('/content_scripts/rotate.svg');
    g_lastClickedImage.style.cursor = `url(${cursorUrl}), auto`;
    g_lastClickedImage.addEventListener(G_IS_ANDROID ? 'touchstart' : 'mousedown', startRotating, { passive: false, });
};

/**
 */
const raiseImage = () => {
    g_lastClickedImage.style.position = 'absolute';
    g_lastClickedImage.style.zIndex = 1000;
};

/**
 * @param message
 */
const dispatchOperation = (message) => {
    /* Sometimes the contextmenu event listener haven't been called and the
     * image is null. Find the image by src.
     */
    if (!g_lastClickedImage) {
        g_lastClickedImage = Array.from(document.querySelectorAll(g_fixableElements.join(',')))
            .find(i => i.src === message.src);
        if (!g_lastClickedImage) {
            console.log(`Can't find image with src: ${message.src}`);
            return;
        }
    }

    if (message.raiseImageChecked)
        raiseImage();

    switch (message.id) {
        // Fallthrough start!
        case 'left-90': case 'left-180': case 'right-90':
        case 'right-180': case 'size-150': case 'size-50':
        // Fallthrough end!
            doOperationOnImage(message);
            break;
        case 'free-resize':
            freelyResizeImage();
            break;
        case 'free-rotate':
            freelyRotateImage();
            break;
        default:
            console.log(`Invalid operation: ${message.operation}`);
    }
};

/**
 * Save the image element that was right-clicked on the last time.
 * @param event_ {MouseEvent}
 */
const saveLastClickedImage = (event_) => {
    if (event_.button !== 2)
        return;
    const tag = event_.target.tagName;
    if (!(g_fixableElements.map(e => e.toUpperCase()).some(e => e === tag)))
        return;

    g_lastClickedImage = event_.target;
};

let g_boundChangeCursor;
/**
 * Listener for mouse button press originated from browser action.
 * @function mediaClickListener
 * @param event_ {MouseEvent}
 * @param message {Object}
 */
const mediaClickListener = (event_, message) => {
    event_.preventDefault();
    event_.stopImmediatePropagation();

    document.removeEventListener('mouseover', g_boundChangeCursor);

    const tag = event_.target.tagName;
    if (!(g_fixableElements.map(e => e.toUpperCase()).some(e => e === tag)))
        return;

    g_lastClickedImage = event_.target;
    dispatchOperation(message);
};

/**
 * @function changeCursor
 * @param message {Object}
 * @param event_ {MouseEvent}
 */
const changeCursor = (message, event_) => {
    const tag = event_.target.tagName;
    if (!(g_fixableElements.map(e => e.toUpperCase()).some(e => e === tag)))
        return;

    let cursor;
    if (message.id.includes('size')) {
        cursor = 'nwse-resize';
    }
    else {
        const cursorUrl = browser.runtime.getURL('/content_scripts/rotate.svg');
        cursor = `url(${cursorUrl}), auto`;
    }
    event_.target.style.setProperty('cursor', cursor, 'important');

    event_.target.addEventListener('mouseout', (e) => {
        e.target.style.setProperty('cursor', 'default', 'important');
    }, { once: true, });
};

/**
 * @function actionFromBrowserAction
 * @param message {Object}
 */
const actionFromBrowserAction = (message) => {
    if (!message.fromBrowserAction) {
        return;
    }

    g_boundChangeCursor = changeCursor.bind(null, message);
    document.addEventListener('click', (e) => mediaClickListener(e, message), {
        once: true,
        capture: true,
    });
    document.addEventListener('mouseover', g_boundChangeCursor);
};

document.addEventListener('contextmenu', saveLastClickedImage);
browser.runtime.onMessage.addListener(dispatchOperation);
browser.runtime.onMessage.addListener(actionFromBrowserAction);
})();
