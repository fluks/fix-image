'use strict';

let lastClickedImage = null;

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
    const transform = lastClickedImage.style.transform;
    switch (message.id) {
        case 'size-150':
            lastClickedImage.width *= 1.5;
            lastClickedImage.height *= 1.5;
            break;
        case 'size-50':
            lastClickedImage.width *= 0.5;
            lastClickedImage.height *= 0.5;
            break;
        case 'left-90':
            lastClickedImage.style.transform = newTransform(transform, -90);
            break;
        case 'left-180':
            lastClickedImage.style.transform = newTransform(transform, -180);
            break;
        case 'right-90':
            lastClickedImage.style.transform = newTransform(transform, 90);
            break;
        case 'right-180':
            lastClickedImage.style.transform = newTransform(transform, 180);
            break;
        default: console.log(`No such operation: ${message.id}`);
    }

    lastClickedImage = null;
};

/**
 * @param e
 */
const startResizing = (e) => {
    e.preventDefault();
    lastClickedImage.removeEventListener('mousedown', startResizing);

    const oldX = e.clientX,
          oldWidth = lastClickedImage.width,
          oldHeight = lastClickedImage.height;
    
    const resize = (ev) => {
        lastClickedImage.width = ev.clientX - oldX;
        lastClickedImage.height = (ev.clientX - oldX) / oldWidth * oldHeight;
    };

    const stopResizing = () => {
        document.removeEventListener('mousemove', resize);
        document.removeEventListener('mouseup', stopResizing);
        lastClickedImage = null;
    };

    document.addEventListener('mousemove', resize);
    document.addEventListener('mouseup', stopResizing);
};

/**
 */
const freelyResizeImage = () => {
    lastClickedImage.addEventListener('mousedown', startResizing);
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
    lastClickedImage.removeEventListener('mousedown', startRotating);

    // Center of image.
    /*const oldX = lastClickedImage.offsetLeft + (lastClickedImage.width / 2),*/
    /*oldY = lastClickedImage.offsetTop + (lastClickedImage.height / 2);*/
    const oldX = e.clientX,
          oldY = e.clientY;

    const rotate = (ev) => {
        const angle = mouseAngle(ev.clientX, ev.clientY, oldX, oldY);
        lastClickedImage.style.transform = `rotate(${angle}deg)`;
    };

    const stopRotating = () => {
        document.removeEventListener('mousemove', rotate);
        document.removeEventListener('mouseup', stopRotating);
        lastClickedImage = null;
    };

    document.addEventListener('mousemove', rotate);
    document.addEventListener('mouseup', stopRotating);
};

/**
 */
const freelyRotateImage = () => {
    lastClickedImage.addEventListener('mousedown', startRotating);
};

/**
 */
const raiseImage = () => {
    lastClickedImage.style.position = 'absolute';
    lastClickedImage.style.zIndex = 1000;
};

/**
 * @param message
 */
const dispatchOperation = (message) => {
    /* Sometimes the contextmenu event listener haven't been called and the
     * image is null. Find the image by src.
     */
    if (!lastClickedImage) {
        lastClickedImage = Array.from(document.getElementsByTagName('img'))
            .find(i => i.src === message.src);
        if (!lastClickedImage) {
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

    lastClickedImage = e.target;
};

document.addEventListener('contextmenu', saveLastClickedImage);
browser.runtime.onMessage.addListener(dispatchOperation);
