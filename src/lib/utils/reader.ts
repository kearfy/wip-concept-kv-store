export class Reader {
    private pos: number;
    private raw: string;

    constructor(raw: string) {
        this.pos = 0;
        this.raw = raw;
    }

    peek(): string | undefined {
        if (this.pos >= this.raw.length) {
            return undefined;
        }
        return this.raw[this.pos];
    }

    next(): string | undefined {
        if (this.pos >= this.raw.length) {
            return undefined;
        }
        const char = this.raw[this.pos];
        this.pos++;
        return char;
    }

    eat(char: string): boolean {
        if (this.peek() === char) {
            this.next();
            return true;
        }
        return false;
    }

    eatWhile(predicate: (char: string) => boolean): string {
        let result = '';
        while (true) {
            const char = this.peek();
            if (!char || !predicate(char)) {
                break;
            }
            result += this.next();
        }
        return result;
    }

    expect(char: string): void {
        if (this.peek() !== char) {
            throw new Error(`Expected ${char} but got ${this.peek()}`);
        }
        this.next();
    }
}