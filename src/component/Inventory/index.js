class HTMLNoitaInventoryElement extends $extends(HTMLElement, {
    /** @type {$ValueOption<"ol"|"ul">} */
    inventoryType: { name: "inventory.type", $default: "ol" },
    /** @type {$ValueOption<"auto">} */
    inventorySize: { name: "inventory.size", $default: "auto" },
    /** @type {$ValueOption<boolean>} */
    displayBlankSlot: { name: "display.blank-slot" }
}) {
    static #styleSheet = [globalCSS, css(embed(`#base.css`), { name: "inventory-base" })];
    #shadowRoot = this.attachShadow({ mode: "open", slotAssignment: "manual" });
    /** @type {HTMLUListElement|HTMLOListElement} */
    #list;
    /** 用于确定是否已经渲染过内容 */
    #rendered = false;

    constructor() {
        super();
        this.#shadowRoot.adoptedStyleSheets = HTMLNoitaInventoryElement.#styleSheet;
    }

    /**
     * ### 初始化列表元素
     * 在初始化后可以使用 `push`,`pop`,`unshift`,`shift`
     * 或者通过返回的列表元素自行添加列表项`<li>`
     * @param  {...HTMLLIElement} lis
     * @returns {HTMLUListElement|HTMLOListElement}
     */
    initList(...lis) {
        this.#list = h[this.inventoryType](...lis);
        return this.#list;
    }

    /**
     * 末尾追加
     * @param  {...Node} nodes
     */
    push(...nodes) {
        for (let i = 0; i < nodes.length; i++) this.#list.append(h.li({ part: "inventory-slot" }, nodes[i]));
    }

    /**
     * 末尾移除
     * @returns {HTMLElement}
     */
    pop() {
        const target = this.#list.children[this.#list.children.length - 1];
        if (target) {
            target.remove();
            return target.children[0];
        }
    }

    /**
     * 开头添加
     * @param  {...Node} nodes
     */
    unshift(...nodes) {
        for (let i = 0; i < nodes.length; i++) this.#list.prepend(h.li({ part: "inventory-slot" }, nodes[i]));
    }

    /**
     * 开头移除
     * @returns {HTMLElement}
     */
    shift() {
        const target = this.#list.children[0];
        if (target) {
            target.remove();
            return target.children[0];
        }
    }
    async contentUpdate() {
        this.#rendered = true;
        // oxfmt-ignore
        /** @type {HTMLUListElement|HTMLOListElement} */
        const list = this.#list ??= h[this.inventoryType]();
        this.#shadowRoot.append(list);
        await DOMContentLoaded;
        const { length } = this.children;
        for (let i = 0; i < length; i++) {
            const slot = h.slot();
            list.append(h.li({ part: "inventory-slot" }, slot));
            // 需要slot节点已经被添加到页面后才能分配成功
            queueMicrotask(() => slot.assign(this.children[i]));
        }
        if (isNaN(this.inventorySize)) return;
        if (this.displayBlankSlot) {
            for (let i = this.inventorySize - list.children.length; i >= 1; i--) list.append(h.li({ part: "inventory-slot" }));
        }
        this.role = "group";
        this.ariaLabel = "Noita 物品槽位";
        {
            const needLoadNodes = this.#shadowRoot.querySelectorAll("noita-spell,noita-wand");
            this.ready = Promise.all([...needLoadNodes].map(e => e.ready));
        }
    }

    async connectedCallback() {
        if (this.#rendered) return;
        this.contentUpdate();
    }

    // oxfmt-ignore
    get [Symbol.toStringTag]() { return "HTMLNoitaInventoryElement" }
}
h["noita-inventory"] = freeze(HTMLNoitaInventoryElement);
