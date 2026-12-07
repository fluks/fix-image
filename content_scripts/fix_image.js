'use strict';

(function() {
if (window.fixImageLoaded) {
    return;
}
window.fixImageLoaded = true;

const g_fixableElements = [ 'img', 'video', 'svg', 'canvas', 'picture', ];
let g_lastClickedImage = null;

/**
 * @param transform {String}
 * @return {String}
 */
const newTransform = (transform, rotation) => {
    if (!transform)
        return `rotate(${rotation}deg)`;

    const match = transform.match(/rotate\( *(-?[\.0-9]+) *(\w*) *\)/);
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
    transform = transform.replace(/rotate\([^\)]*\)/, `rotate(${rotation}deg)`);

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
            g_lastClickedImage.style.transform = newTransform(transform, -90);
            break;
        case 'left-180':
            g_lastClickedImage.style.transform = newTransform(transform, -180);
            break;
        case 'right-90':
            g_lastClickedImage.style.transform = newTransform(transform, 90);
            break;
        case 'right-180':
            g_lastClickedImage.style.transform = newTransform(transform, 180);
            break;
        default: console.log(`No such operation: ${message.id}`);
    }

    g_lastClickedImage = null;
};

/**
 * @param e
 */
const startResizing = (e) => {
    e.preventDefault();
    g_lastClickedImage.removeEventListener('mousedown', startResizing);

    const oldX = e.clientX,
          oldWidth = g_lastClickedImage.width,
          oldHeight = g_lastClickedImage.height;
    
    const resize = (ev) => {
        g_lastClickedImage.width = ev.clientX - oldX;
        g_lastClickedImage.height = (ev.clientX - oldX) / oldWidth * oldHeight;
    };

    const stopResizing = () => {
        document.removeEventListener('mousemove', resize);
        document.removeEventListener('mouseup', stopResizing);
        g_lastClickedImage.style.cursor = 'default';
        g_lastClickedImage = null;
    };

    document.addEventListener('mousemove', resize);
    document.addEventListener('mouseup', stopResizing);
};

/**
 */
const freelyResizeImage = () => {
    g_lastClickedImage.style.cursor = 'nwse-resize';
    g_lastClickedImage.addEventListener('mousedown', startResizing);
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
    g_lastClickedImage.removeEventListener('mousedown', startRotating);

    // Center of image.
    /*const oldX = g_lastClickedImage.offsetLeft + (g_lastClickedImage.width / 2),*/
    /*oldY = g_lastClickedImage.offsetTop + (g_lastClickedImage.height / 2);*/
    const oldX = e.clientX,
          oldY = e.clientY;

    const rotate = (ev) => {
        const angle = mouseAngle(ev.clientX, ev.clientY, oldX, oldY);
        g_lastClickedImage.style.transform = `rotate(${angle}deg)`;
    };

    const stopRotating = () => {
        document.removeEventListener('mousemove', rotate);
        document.removeEventListener('mouseup', stopRotating);
        g_lastClickedImage.style.cursor = 'default';
        g_lastClickedImage = null;
    };

    document.addEventListener('mousemove', rotate);
    document.addEventListener('mouseup', stopRotating);
};

/**
 */
const freelyRotateImage = () => {
    const cursorUrl = browser.runtime.getURL('/content_scripts/rotate.svg');
    g_lastClickedImage.style.cursor = `url(${cursorUrl}), auto`;
    g_lastClickedImage.addEventListener('mousedown', startRotating);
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
 * @param e {MouseEvent}
 */
const saveLastClickedImage = (e) => {
    if (e.button !== 2)
        return;
    if (e.target.tagName !== 'IMG')
        return;

    g_lastClickedImage = e.target;
};

const mediaClickListener = (e, message) => {
    dispatchOperation(message);
};

const actionFromBrowserAction = (message) => {
    if (!message.fromBrowserAction) {
        return;
    }

    document.addEventListener('click', (e) => mediaClickListener(e, message), { once: true, });
};

document.addEventListener('contextmenu', saveLastClickedImage);
browser.runtime.onMessage.addListener(dispatchOperation);
browser.runtime.onMessage.addListener(actionFromBrowserAction);
})();
