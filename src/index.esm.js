/** #home: 主入口 @file Noita Web Lib */

let console = ((blank = _ => 0) => new Proxy({}, { get: () => blank }))();
embed(`#public/polyfill.js`);
const env = {
    dev: false,
    offscreen: false
};
if (globalThis.globalAsset) {
    const raw = fetch;
    globalThis.fetch = (input, init) => raw(globalAsset(input)?.base64 ?? input, init);
}
embed(`#embedList.js`);
/** @type {Console} 代理console实现在非dev模式下不在控制台显示调试信息 */
/**
 *
 * @param {string} mode
 * @returns {string}
 */
const noitaLib = mode => {
    const ver = "1.0";
    const author = "半导体果冻";
    const font_style = "font-family:'Fira Code','HarmonyOS Sans SC';,monospace";
    for (const p of (mode ?? "").split(/\s+/)) env[p.toLowerCase()] = true;
    if (env.dev) console = window.console;
    offscreenCSS.disabled = !env.offscreen;
    fetch(embed(`#Noita logo.webp`)).then(async resp => {
        // oxfmt-ignore
        console.log(
            `\n%cNoita%c Web 构建工具库\n%cver%c${ver}_bate%c\nmade by ${author}`,
             `color:#0000;line-height:70px;font-size:40px;background-repeat:no-repeat;background-position:center;background-image:url('${resp.url}');`,
            `${font_style}line-height:60px;color:#DDD;font-size:16px;font-weight:bold;text-shadow:0 0 3px #FFF;`,
            `${font_style}color:#FFF;background-color:#50743E;padding:0 5px;border-radius:3px 0 0 3px;`,
            `${font_style}color:#FFF;background-color:#AAA;padding:0 5px;border-radius:0 3px 3px 0;`,
            `${font_style}font-size:12px;`);
    });
    return ver;
};
runAtEnd.run();
// 允许按需导入
export { translation, Material, Entity, Spell, Wand, Perk, Container, Message, Status, cursor, XML, CSV };
// 提供默认导出 允许直接使用 import noitaLib form "./noitaLib.esm.js" 的方式进行导入
export default Object.freeze(
    Object.assign(noitaLib, {
        translation,
        Material,
        Entity,
        Spell,
        Wand,
        Perk,
        Container,
        Message,
        Status,
        Orb,
        cursor,
        XML,
        CSV
    })
);
