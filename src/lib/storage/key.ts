export function validateKey(key: string) {
    if (!isValidKey(key)) throw new Error('Key is invalid: Either empty or contains invalid characters');
}

export function isValidKey(key: string): boolean {
    return key.length > 0 && key.split('').every(isValidKeyChar);
}

// Keys can contain a-Z, 0-9, :, ., -, and _
export function isValidKeyChar(key: string): boolean {
    const keyCode = key.charCodeAt(0);
    return (keyCode >= 48 && keyCode <= 57) || // 0-9
           (keyCode >= 65 && keyCode <= 90) || // A-Z
           (keyCode >= 97 && keyCode <= 122) || // a-z
           keyCode === 58 || // :
           keyCode === 46 || // .
           keyCode === 45 || // -
           keyCode === 95; // _
}