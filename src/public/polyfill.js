/**
 * ## Polyfill 等到firefox正式支持这些函数时 此文件就可以不需要嵌入了
 */

{
    /**
     * 最新提案 [Iterator Chunking](https://github.com/tc39/proposal-iterator-chunking)
     */
    function* chunks(size) {
        if (!Number.isInteger(size) || size < 1) throw new RangeError("chunkSize must be a positive integer");
        let chunk = [];
        while (true) {
            const { value, done } = this.next();
            if (done) {
                if (chunk.length) yield chunk;
                return;
            }
            chunk.push(value);
            if (chunk.length === size) {
                yield chunk;
                chunk = [];
            }
        }
    }
    if(!Iterator.prototype.chunks) {
        Reflect.defineProperty(Iterator.prototype, "chunks", {
            value: chunks,
            enumerable: false,
            configurable: false
        });
    }
}
{
    // Map 新API补丁
    const getOrInsert = function (key, defaultValue) {
        if (this.has(key)) return this.get(key);
        this.set(key, defaultValue);
        return defaultValue;
    };
    const getOrInsertComputed = function (key, callback) {
        if (typeof callback !== "function") {
            throw new TypeError("getOrInsertComputed: callback must be a function");
        }
        if (this.has(key)) return this.get(key);
        const value = callback(key);
        this.set(key, value);
        return value;
    };
    Map.prototype.getOrInsert ??= getOrInsert;
    WeakMap.prototype.getOrInsert ??= getOrInsert;
    Map.prototype.getOrInsertComputed ??= getOrInsertComputed;
    WeakMap.prototype.getOrInsertComputed ??= getOrInsertComputed;
}
