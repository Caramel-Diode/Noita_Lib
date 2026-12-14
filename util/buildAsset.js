import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

/** @type {Array<Buffer>} */
const allFile = [];
/**
 * 获取目录树结构
 * @param {string} dirPath
 */
const getDirTree = dirPath => {
    const result = {};
    const files = {};
    for (const dirent of fs.readdirSync(dirPath, { withFileTypes: true })) {
        const p = path.join(dirPath, dirent.name);
        if (dirent.isDirectory()) {
            result[dirent.name] = getDirTree(p);
            continue;
        } else if (dirent.isFile()) {
            const extname = path.extname(p);
            files[extname] ??= [];
            files[extname].push([dirent.name, p]);
        }
    }
    // 同类聚合 优化压缩率
    for (const extname in files) {
        for (const [name, p] of files[extname]) {
            result[name] = fs.statSync(p).size;
            allFile.push(fs.readFileSync(p));
        }
    }
    return result;
};
const targetPath = path.join("dist");
let jsonstr = JSON.stringify(getDirTree(targetPath));
// 4字节 长度n
// n字节 json目录
// 文件数据
const header = Buffer.alloc(4 + Buffer.byteLength(jsonstr, "utf-8"));
header.writeUint32BE(jsonstr.length, 0);
header.write(jsonstr, 4, "utf-8");
const outbin = Buffer.concat([header, ...allFile]);
console.log("大小:", outbin.length);

const { constants } = zlib;
const compressed = zlib.gzipSync(outbin, { level: constants.Z_BEST_COMPRESSION, memLevel: 9 });
console.log("压缩后大小:", compressed.length);
fs.writeFileSync(path.join(import.meta.dirname, "asset.bin.gz"), compressed);
fs.writeFileSync(path.join(import.meta.dirname, "asset.bin"), outbin);
