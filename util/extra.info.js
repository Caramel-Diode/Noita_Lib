/**
 * ### 🛠️ 将文件嵌入该位置
 * ---
 * 二进制文件将转为`base64`字符串
 * css 转为字符串
 * @param {string} path 目标文件路径 `#`前缀表示相对该文件的位置
 * @returns {string|meta_data} "字符串" 或 `元数据`
 */
const embed = path => {};

// 全局资源 当非singleFile资源时需要此函数实现

/**
 * @param {string} name
 * @param {"base64url"|"bloburl"|"blob"|"text"} format
 */
const globalAsset = await(async asseturl => {
    const ds = new DecompressionStream("gzip");
    const writer = ds.writable.getWriter();
    writer.write(await (await fetch(asseturl)).arrayBuffer());
    writer.close();
    const binBuffer = await new Response(ds.readable).arrayBuffer();
    /**
     * 获取拓展名
     * @param {string} path
     */
    const extname = path => {
        const last = path.split("/").at(-1);
        if (!last) return null;
        if (!last.includes(".")) return null;
        return last.split(".").at(-1).toLowerCase();
    };
    const textDecoder = new TextDecoder("utf-8");
    /**
     * @typedef {`${string}.${Extname}`} FileName
     */

    class PathObj {
        /**
         * @param {string} path
         * @param {DirObj|null} parent
         */
        constructor(parent = null) {
            /** @type {DirObj|null} */
            this.parent = parent;
        }
        get path() {
            if (!this.parent) return this.dir ?? this.file;
            return this.parent.path + "/" + (this.dir ?? this.file);
        }
    }

    class DirObj extends PathObj {
        /**
         * @param {string} dirname
         * @param {DirObj} parent
         */
        constructor(dirname, parent) {
            super(parent);
            this.dir = dirname;
            /** @type {DirList} */
            this.content = [];
        }
        get descendant() {
            /** @type {DirList} */
            const result = [];
            for (const e of this.content) {
                if (e.dir) result.push(...e.descendant, e);
                else result.push(e);
            }
            return result;
        }
        get descendantDir() {
            /** @type {DirList} */
            const result = [];
            for (const e of this.content) {
                if (e.dir) result.push(...e.descendantDir, e);
            }
            return result;
        }
        get descendantFile() {
            /** @type {DirList} */
            const result = [];
            for (const e of this.content) {
                if (e.dir) result.push(...e.descendantFile);
                else result.push(e);
            }
            return result;
        }
    }
    DirObj.prototype[Symbol.toStringTag] = "📁";
    class FileObj extends PathObj {
        /**
         * @template {string|null} E
         * @template {string|null} T
         * @param {E} ext
         * @param {T} mimetype
         * @param {string} [symbol]
         * @returns {new() => FileObj & {ext:T,contentType:mimetype}}
         */
        static #createType(ext, mimetype, symbol) {
            return class extends this {
                static {
                    Reflect.defineProperty(this.prototype, "ext", { value: ext });
                    Reflect.defineProperty(this.prototype, "contentType", { value: mimetype });
                    if (symbol) Reflect.defineProperty(this.prototype, Symbol.toStringTag, { value: symbol });
                }
            };
        }
        static HTML = this.#createType("html", "text/html", "📙");
        static CSS = this.#createType("css", "text/css", "📘");
        static JS = this.#createType("js", "text/javascript", "📒");
        static FLAC = this.#createType("flac", "audio/flac", "🎵");
        static PNG = this.#createType("png", "image/png", "🖼️");
        static WEBP = this.#createType("webp", "image/webp", "🖼️");
        /**
         *
         * @param {string} filename
         * @param {string} path
         * @param {DirObj|null} parent
         * @param {number} offset
         * @param {number} length
         * @returns {FileObj}
         */
        static create(filename, parent, offset, length) {
            const ext = extname(filename);
            if (ext === "html") return new this.HTML(filename, parent, offset, length);
            if (ext === "css") return new this.CSS(filename, parent, offset, length);
            if (ext === "js") return new this.JS(filename, parent, offset, length);
            if (ext === "flac") return new this.FLAC(filename, parent, offset, length);
            if (ext === "png") return new this.PNG(filename, parent, offset, length);
            if (ext === "webp") return new this.WEBP(filename, parent, offset, length);
            return new this(filename, parent, offset, length);
        }
        #view;
        /**
         * @param {string} filename
         * @param {DirObj|null} parent
         * @param {number} offset
         * @param {number} length
         */
        constructor(filename, parent, offset, length) {
            super(parent);
            this.file = filename;
            this.#view = new DataView(binBuffer, offset, length);
        }
        get text() {
            return textDecoder.decode(this.#view);
        }
        get blob() {
            return new Blob([this.#view], { type: this.contentType });
        }
        get base64() {
            const { buffer, byteOffset, byteLength } = this.#view;
            return `data:${this.contentType};base64,${new Uint8Array(buffer, byteOffset, byteLength).toBase64({ alphabet: "base64" })}`;
        }
        /** @abstract */
        get ext() {
            return extname(this.file);
        }
        /** @abstract */
        get contentType() {
            return "application/octet-stream";
        }
    }
    FileObj.prototype[Symbol.toStringTag] = "📄";

    const view = new DataView(binBuffer);
    const infoLength = view.getUint32(0);
    let offset = 4 + infoLength;
    const assetInfo = JSON.parse(textDecoder.decode(new Uint8Array(binBuffer.slice(4, 4 + infoLength))));

    const paths = {
        /** @type {Map<string,DirObj|FileObj>} 所有路径 */
        all: new Map(),
        /** @type {Map<string,DirObj>} 所有目录的路径 */
        dir: new Map(),
        /** @type {Map<string,FileObj>} 所有文件路径 */
        file: new Map(),
        /** @type {Record<Extname,Map<string,FileObj>>} */
        fileByType: {},
        /** @type {Record<string,Set<string>>} */
        nameMap: {}
    };
    /** @type {DirObj} */
    const rootTree = new DirObj("");
    buildData: (function f(data = assetInfo, tree = rootTree) {
        for (const key in data) {
            const value = data[key];
            if (typeof value === "object") {
                const newTree = new DirObj(key, tree);
                tree.content.push(newTree);
                f(value, newTree);
            } else {
                // value 为 number 表示长度
                const fObj = FileObj.create(key, tree, offset, value);
                tree.content.push(fObj);
                offset += value;
            }
        }
    })();
    initRootTree: (function f(dirObj = rootTree) {
        const dirs = [];
        /** @type {Array<FileObj>} */
        const files = [];
        for (const e of dirObj.content) {
            if (e.dir) {
                dirs.push(e);
                continue;
            }
            files.push(e);
        }
        dirObj.content = [...dirs, ...files];
        // 广度优先
        for (const e of [dirObj, ...dirObj.content]) {
            const { path } = e;
            paths.all.set(path, e);
            (paths.nameMap[e.dir ?? e.file] ??= new Set()).add(path);
            if (e.file) {
                paths.file.set(path, e);
                if (e.ext) (paths.fileByType[e.ext] ??= new Map()).set(path, e);
            } else paths.dir.set(path, e);
        }
        for (const e of dirs) f(e);
    })();
    console.log("资源准备完成");
    console.log(rootTree);
    return name => {
        if (!name.startsWith("/")) name = "/" + name;
        const fobj = paths.all.get(name);
        if (!fobj) return null;
        return fobj;
    };
})(".");
