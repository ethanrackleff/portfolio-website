function openReader(host, controls, book) {
    const [previous, next] = controls.querySelectorAll("button");
    const counter = controls.querySelector("output");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const spread = document.createElement("div");
    spread.className = "open-book";
    host.replaceChildren(spread);
    host.scrollTop = 0;
    let leaves = [], start = 0, stride = 1;

    function leaf(side, entry) {
        const page = document.createElement("div");
        page.className = "book-leaf " + side;
        if (!entry) {
            page.classList.add("frontispiece");
            if (side === "right") {
                page.innerHTML = shelfTrinket("fox");
                return page;
            }
            page.innerHTML = `<strong></strong><span></span>`;
            page.querySelector("strong").textContent = book.title;
            page.querySelector("span").textContent = book.author;
            return page;
        }
        page.innerHTML = `<header></header><div class="leaf-body"><p></p></div><footer></footer>`;
        page.querySelector("header").textContent = stride === 1
            ? [book.title, book.author].filter(Boolean).join(" · ")
            : (side === "left" ? book.title : book.author || book.title);
        page.querySelector("p").textContent = entry.text;
        if (entry.kind === "note") page.classList.add("personal-note");
        if (entry.kind === "blank") page.classList.add("blank-leaf");
        const cite = entry.source ? (entry.source.includes("–") ? "pp. " : "p. ") + entry.source : "";
        page.querySelector("footer").textContent = entry.kind === "note" ? ["Note", cite].filter(Boolean).join(" · ") : cite || "◆";
        return page;
    }

    function paginate() {
        if (!spread.clientWidth || !spread.clientHeight) return;
        const anchor = leaves[start] || leaves[start + 1];
        stride = spread.clientWidth >= 565 ? 2 : 1;
        spread.classList.toggle("single", stride === 1);
        const sample = leaf("right", {});
        spread.replaceChildren(sample);
        const body = sample.querySelector(".leaf-body");
        const paragraph = body.querySelector("p");
        leaves = stride === 2 ? [null] : [];
        for (const [index, entry] of (book.pages || []).entries()) {
            sample.classList.toggle("personal-note", entry.kind === "note");
            const text = entry.kind === "quote" ? "“" + entry.text + "”" : entry.text;
            const words = text.split(" ");
            for (let begin = 0; begin < words.length;) {
                let end = words.length, low = begin + 1, high = end;
                while (low <= high) {
                    paragraph.textContent = words.slice(begin,end).join(" ");
                    if (paragraph.offsetHeight <= body.clientHeight) low = end + 1;
                    else high = end - 1;
                    end = Math.floor((low + high) / 2);
                }
                end = Math.max(begin + 1, high);
                if (words.length - end > 0 && words.length - end < (end - begin) / 4) {
                    end = Math.ceil((begin + words.length) / 2);
                }
                leaves.push({...entry, index, begin, text:words.slice(begin,end).join(" ")});
                begin = end;
            }
        }
        if (!book.pages?.length) leaves.push({kind:"blank",text:"No notes yet"});
        const at = anchor ? leaves.findLastIndex(part => part && part.index === anchor.index && part.begin <= anchor.begin) : 0;
        start = Math.max(0, at - at % stride);
        render();
    }

    function render(direction = 0) {
        const old = [...spread.querySelectorAll(".book-leaf:not([aria-hidden])")];
        const pages = stride === 2 ? [leaf("left", leaves[start]), leaf("right", leaves[start+1])]
            : [leaf("right", leaves[start])];
        spread.replaceChildren(...pages);
        previous.disabled = !start;
        next.disabled = start + stride >= leaves.length;
        controls.hidden = previous.disabled && next.disabled;
        const first = Math.max(1, start + (stride === 1 ? 1 : 0));
        const total = leaves.length - stride + 1;
        const last = Math.min(start + 1, total);
        counter.value = (first === last ? first : first + "–" + last) + " / " + total;
        if (!direction || reduced.matches) return;
        const forward = direction > 0;
        const outgoing = forward ? old.at(-1) : old[0];
        const incoming = forward ? pages[0] : pages.at(-1);
        for (const page of old) {
            page.getAnimations().forEach(animation => animation.cancel());
            page.style.zIndex = "";
            page.setAttribute("aria-hidden","true");
            spread.append(page);
        }
        const tilt = forward ? -90 : 90;
        const rotate = angle => "rotateY(" + angle + "deg)";
        outgoing.style.zIndex = "2";
        incoming.style.zIndex = "3";
        const duration = 170;
        outgoing.animate([{transform:rotate(0)}, {transform:rotate(tilt)}], {duration, fill:"forwards", easing:"ease-in"});
        const flip = incoming.animate([{transform:rotate(-tilt)}, {transform:rotate(0)}],
            {duration, delay:duration, fill:"backwards", easing:"ease-out"});
        flip.onfinish = () => {
            incoming.style.zIndex = "";
            old.forEach(page => page.remove());
        };
    }

    function turn(direction) {
        const target = start + direction * stride;
        if (target < 0 || target >= leaves.length) return;
        start = target;
        render(direction);
    }
    previous.onclick = () => turn(-1);
    next.onclick = () => turn(1);
    spread.onclick = event => {
        if (window.getSelection()?.isCollapsed) {
            const box = spread.getBoundingClientRect();
            turn(event.clientX < box.left + box.width / 2 ? -1 : 1);
        }
    };
    let touch;
    spread.ontouchstart = event => { touch = event.touches.length === 1 ? event.touches[0] : null; };
    spread.ontouchend = event => {
        if (!touch) return;
        const dx = event.changedTouches[0].clientX - touch.clientX;
        const dy = event.changedTouches[0].clientY - touch.clientY;
        if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.5)) turn(dx < 0 ? 1 : -1);
        touch = null;
    };
    const resize = new ResizeObserver(paginate);
    resize.observe(spread);
    return {turn, destroy() {
        resize.disconnect();
        previous.onclick = next.onclick = null;
    }};
}
