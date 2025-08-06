import { Reader } from '../utils/reader';
import { isValidKeyChar } from './key';

// parses a string
export function rng(args: TemplateStringsArray): IDBKeyRange {
    if (args.length > 1) {
        throw new Error('rng() takes at most 1 argument');
    }

    const reader = new Reader(args[0] || '');
    const left = parseBound(reader);
    const [leftInclusive, rightInclusive] = parseRangeOp(reader);
    const right = parseBound(reader);

    if (leftInclusive && !left) {
        throw new Error('Range cannot be left inclusive without a left bound');
    }
    if (rightInclusive && !right) {
        throw new Error('Range cannot be right inclusive without a right bound');
    }

    if (left && right) {
        return IDBKeyRange.bound(left, right, leftInclusive, rightInclusive);
    }

    if (left) {
        return IDBKeyRange.lowerBound(left, leftInclusive);
    }

    return IDBKeyRange.upperBound(right, rightInclusive);
}

export function isolateRange(range: IDBKeyRange, prefix: string): IDBKeyRange {
    const left = range.lower ? prefix + range.lower : undefined;
    const right = range.upper ? prefix + range.upper : undefined;

    if (left && right) {
        return IDBKeyRange.bound(left, right, range.lowerOpen, range.upperOpen);
    }

    if (left) {
        return IDBKeyRange.lowerBound(left, range.lowerOpen);
    }

    return IDBKeyRange.upperBound(right, range.upperOpen);
}

function parseBound(reader: Reader): string | undefined {
    return reader.eatWhile(isValidKeyChar);
}

function parseRangeOp(reader: Reader): [boolean, boolean] {
    const leftInclusive = !reader.eat('>');
    reader.expect('.');
    reader.expect('.');
    const rightInclusive = reader.eat('=');
    return [leftInclusive, rightInclusive];
}