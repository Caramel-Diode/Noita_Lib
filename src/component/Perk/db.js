/**
 * 天赋图标
 */
class Icon extends $icon(12, "天赋") {
    static urls = new SpriteSpliter("PerkIcons", embed(`#icon.png`), null, 111).results;

    /** @type {PerkData?} */ #data;

    /** @param {PerkData} data  */
    constructor(data) {
        super(12);
        this.#data = data;
    }

    async connectedCallback() {
        const data = this.#data ?? PerkData.query(this.dataset.id);
        this.alt = data.name;
        this.src = await data.asyncIconUrl;
    }
}

Icon.define("-perk");

class PerkData {
    static data = {
        /** @type {Array<PerkData>} */ all: [],
        /** @type {Map<String,PerkData>} */ map: new Map()
    };
    /** ⚪️ 空天赋 @type {PerkData} */
    static $NULL;
    static #typeList = [/* 特殊 */ "null", /* 普通 */ "common", /* 一次性 */ "disposable", /* 精粹 */ "essence"];
    /** @type {number} 图标索引 */
    #iconIndex;

    /** @param {Array} data */
    constructor(data, index) {
        this.#iconIndex = index;
        [
            , //====================[0] id 名称
            this.desc, //===========[1] 描述
            , //====================[2] 类型
            this.maxStack, //=======[3] 堆叠极限
            this.maxInPool, //======[4] 池含量
            this.gameEffect, //=====[5] 游戏效果
            , //====================[6] 敌人可用性
        ] = data;

        [this.id, this.name] = data[0].split(" ");
        /** @type {string} 类型 [特殊,普通,一次性,精粹] */
        this.type = PerkData.#typeList[data[2]];
        /** @type {boolean} 敌人能否使用 */
        this.usableByEnemies = data[7] === 1;
    }

    /* oxfmt-ignore */
    get icon() { return new Icon(this); }

    /** @return {Promise<String>} */
    get asyncIconUrl() {
        return new Promise(resolve => Icon.urls.then(value => resolve(value[this.#iconIndex])));
    }

    /* oxfmt-ignore */
    get nameKey() { return "perk_" + this.id.toLowerCase(); }
    /* oxfmt-ignore */
    get descKey() { return "perkdesc_" + this.id.toLowerCase(); }

    /**
     *  @param {PerkId|PerkName} key
     * @returns {PerkData}
     */
    static query = key => {
        if (key[0] === "$") return this.$NULL[key] ?? this.$NULL;
        else return this.data.map.get(key) ?? this.$NULL;
    };

    /** 初始化数据库 */
    static init() {
        this.$NULL = new this(["_NULL 空白", "NULL", 0, 0, 0, "", 0]);
        this.$NULL.$common = freeze(new this(["$common 普通天赋", "普通天赋", 1, 0, 0, "", 0]));
        this.$NULL.$disposable = freeze(new this(["$disposable 一次性天赋", "一次性天赋", 2, 0, 0, "", 0]));
        this.$NULL.$essence = freeze(new this(["$essence 精粹", "精粹", 3, 0, 0, "", 0]));
        freeze(this.$NULL);

        const raw = embed(`#data.js`);
        // oxfmt-ignore
        raw.values().chunks(7).forEach((v, i) => {
            const data = freeze(new this(v, i));
            const storage = this.data;
            storage.all.push(data);
            storage.map.set(data.id, data);
            storage.map.set(data.name, data);
        });

        // 特殊天赋 --- 贪婪诅咒
        const greedCurse = new this(["GREED_CURSE 贪婪诅咒", "敌人会掉落3倍的黄金，但你要承受恐怖的诅咒！", 0, 128, 0, "", 0]);
        Object.defineProperty(greedCurse, "icon", {
            get() {
                const img = new Image();
                img.alt = `天赋图标:${this.name}`;
                img.src = embed(`#icon_greedCurse.png`);
                return img;
            }
        });
        Object.freeze(greedCurse);
        this.data.all.push(greedCurse);
        this.data.map.set(greedCurse.id, greedCurse);
        this.data.map.set(greedCurse.name, greedCurse);
    }
}
