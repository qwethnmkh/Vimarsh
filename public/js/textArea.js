export function initTextAreaEditor({
    textArea,
    bold,
    italic,
    underline,
    colorname,
    colourBtn,
    fontSize,
    setfont,
    codeblock,
    h1Btn,
    olBtn,
    ulBtn,
    highlightColor,
    highlightBtn,
    noteBtn,
    funfactBtn,
    warningBtn,
    lineBtn,
    replaceThis,
    replaceWith,
    replaceAll,
    saveTabContent
}) {
    const highlightRegex = /{highlight\s+[a-zA-Z0-9#]+?}/g;
    const fontSizeReg = /{size\s+[0-9]+}/g;
    const colorRegex = /{color\s+[a-zA-Z0-9#]+?}/g;

    function getCaretCharacterOffsetWithin(element) {
        let caretOffset = 0;
        const sel = window.getSelection();
        if (sel.rangeCount > 0) {
            const range = sel.getRangeAt(0);
            const preCaretRange = range.cloneRange();
            preCaretRange.selectNodeContents(element);
            preCaretRange.setEnd(range.endContainer, range.endOffset);
            caretOffset = preCaretRange.toString().length;
        }
        return caretOffset;
    }

    function setCaretPosition(element, offset) {
        const range = document.createRange();
        const sel = window.getSelection();
        let currentOffset = 0;
        let nodeToTarget = null;

        function traverse(node) {
            if (node.nodeType === Node.TEXT_NODE) {
                if (currentOffset + node.length >= offset) {
                    nodeToTarget = node;
                    return true;
                }
                currentOffset += node.length;
            } else {
                for (let i = 0; i < node.childNodes.length; i++) {
                    if (traverse(node.childNodes[i])) return true;
                }
            }
            return false;
        }

        traverse(element);

        if (nodeToTarget) {
            range.setStart(nodeToTarget, offset - currentOffset);
            range.collapse(true);
        } else {
            range.selectNodeContents(element);
            range.collapse(false);
        }
        sel.removeAllRanges();
        sel.addRange(range);
    }

    function applyFormatTag(openTag, closeTag) {
        let selection = window.getSelection();
        if (!selection.rangeCount) return;

        let range = selection.getRangeAt(0);

        if (selection.isCollapsed) {
            let fallbackText = closeTag ? `${openTag}${closeTag}` : openTag;
            let textNode = document.createTextNode(fallbackText);
            range.insertNode(textNode);

            range.setStart(textNode, openTag.length);
            range.collapse(true);
            selection.removeAllRanges();
            selection.addRange(range);
        } else {
            let selectedText = range.toString();
            if (selectedText.includes(openTag) && selectedText.includes(closeTag)) {
                selectedText = selectedText.replaceAll(openTag, '').replaceAll(closeTag, '');
            } else {
                selectedText = `${openTag}${selectedText}${closeTag}`;
            }

            range.deleteContents();
            let newTextNode = document.createTextNode(selectedText);
            range.insertNode(newTextNode);

            selection.removeAllRanges();
        }

        renderLiveSpan();
    }

    function inspectText(selectedText) {
        bold.classList.toggle('clicked', selectedText.includes('{b}') && selectedText.includes('{/b}'));
        italic.classList.toggle('clicked', selectedText.includes('{i}') && selectedText.includes('{/i}'));
        underline.classList.toggle('clicked', selectedText.includes('{u}') && selectedText.includes('{/u}'));
        codeblock.classList.toggle('clicked', selectedText.includes('{code}') && selectedText.includes('{/code}'));
        colourBtn.classList.toggle('clicked', colorRegex.test(selectedText) && selectedText.includes('{/color}'));
        setfont.classList.toggle('clicked', fontSizeReg.test(selectedText) && selectedText.includes('{/size}'));

        h1Btn.classList.toggle('clicked', selectedText.includes('{h1}') && selectedText.includes('{/h1}'));
        olBtn.classList.toggle('clicked', selectedText.includes('{ol}') && selectedText.includes('{/ol}'));
        ulBtn.classList.toggle('clicked', selectedText.includes('{ul}') && selectedText.includes('{/ul}'));
        highlightBtn.classList.toggle('clicked', highlightRegex.test(selectedText) && selectedText.includes('{/highlight}'));
        noteBtn.classList.toggle('clicked', selectedText.includes('{note}') && selectedText.includes('{/note}'));
        funfactBtn.classList.toggle('clicked', selectedText.includes('{funfact}') && selectedText.includes('{/funfact}'));
        warningBtn.classList.toggle('clicked', selectedText.includes('{warning}') && selectedText.includes('{/warning}'));
        lineBtn.classList.toggle('clicked', selectedText.includes('{line}'));
    }

    function removeClicked() {
        bold.classList.remove('clicked');
        italic.classList.remove('clicked');
        underline.classList.remove('clicked');
        codeblock.classList.remove('clicked');
        colourBtn.classList.remove('clicked');
        setfont.classList.remove('clicked');
        h1Btn.classList.remove('clicked');
        olBtn.classList.remove('clicked');
        ulBtn.classList.remove('clicked');
        highlightBtn.classList.remove('clicked');
        noteBtn.classList.remove('clicked');
        funfactBtn.classList.remove('clicked');
        warningBtn.classList.remove('clicked');
        lineBtn.classList.remove('clicked');
    }

    function renderLiveSpan() {
        let savedCaretOffset = getCaretCharacterOffsetWithin(textArea);
        let freshText = textArea.textContent;

        freshText = freshText.replace(/&/g, '&&aammpp;')
            .replace(/</g, '&&lltt;')
            .replace(/>/g, '&&ggtt;');

        freshText = freshText.replace(/{\/?[a-zA-Z][\w-]*(?:\s+[^}]*)?}/g, (tag) => {
            const tagNameMatch = tag.match(/^{\/?([a-zA-Z][\w-]*)/);
            const tagName = tagNameMatch ? tagNameMatch[1].toLowerCase() : '';
            const lowerTag = tag.toLowerCase();
            let className = 'generic-tag-span';

            if (['b', 'strong'].includes(tagName)) {
                className = 'bold-span';
            } else if (['i', 'em'].includes(tagName)) {
                className = 'italic-span';
            } else if (['u', 'ins'].includes(tagName)) {
                className = 'underline-span';
            } else if (['code', 'cw', 'kbd'].includes(tagName)) {
                className = 'code-span';
            } else if (['highlight', 'mark'].includes(tagName) || (tagName === 'span' && lowerTag.includes('background-color'))) {
                className = 'highlight-span';
            } else if (tagName === 'color' || (tagName === 'span' && /(^|\s)color\s*:/.test(lowerTag))) {
                className = 'color-span';
            } else if (tagName === 'size' || (tagName === 'span' && lowerTag.includes('font-size'))) {
                className = 'size-span';
            } else if (/^h[1-6]$/.test(tagName)) {
                className = 'h1-span';
            } else if (['ol', 'ul', 'li'].includes(tagName)) {
                className = 'list-span';
            } else if (['line', 'hr', 's', 'del'].includes(tagName)) {
                className = 'line-span';
            } else if (tagName === 'note') {
                className = 'note-span';
            } else if (tagName === 'funfact') {
                className = 'funfact-span';
            } else if (tagName === 'warning') {
                className = 'warning-span';
            } else if (['table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption'].includes(tagName)) {
                className = 'table-span';
            }

            return `<span class="${className}">${tag}</span>`;
        });

        freshText = freshText.replace(/&&aammpp;/g, '&amp;')
            .replace(/&&lltt;/g, '&lt;')
            .replace(/&&ggtt;/g, '&gt;');

        freshText = freshText.replace(/(?:keys|key)\s*=\s*\[[^\]]+\]/i, `<span class="keys-span">$&</span>`);

        textArea.innerHTML = freshText;
        setCaretPosition(textArea, savedCaretOffset);
    }

    textArea.addEventListener('input', (e) => {
        if (typeof saveTabContent === 'function') {
            saveTabContent();
        }

        if (e.inputType === 'insertText' && e.data === ' ') {
            return;
        }

        renderLiveSpan();
    });

    textArea.addEventListener('keydown', (k) => {
        if ((k.ctrlKey || k.metaKey) && k.key.toLowerCase() === 'b') {
            k.preventDefault(); bold.click();
        }
        if ((k.ctrlKey || k.metaKey) && k.key.toLowerCase() === 'i') {
            k.preventDefault(); italic.click();
        }
        if ((k.ctrlKey || k.metaKey) && k.key.toLowerCase() === 'u') {
            k.preventDefault(); underline.click();
        }
        if ((k.ctrlKey || k.metaKey) && k.key.toLowerCase() === '/') {
            k.preventDefault(); codeblock.click();
        }
        if ((k.ctrlKey || k.metaKey) && k.key.toLowerCase() === 'p') {
            k.preventDefault(); colourBtn.click();
        }
        if ((k.ctrlKey || k.metaKey) && k.key.toLowerCase() === 's') {
            k.preventDefault(); setfont.click();
        }
    });

    bold.addEventListener('click', () => applyFormatTag('{b}', '{/b}'));
    italic.addEventListener('click', () => applyFormatTag('{i}', '{/i}'));
    underline.addEventListener('click', () => applyFormatTag('{u}', '{/u}'));
    codeblock.addEventListener('click', () => applyFormatTag('{code}', '{/code}'));

    replaceAll.addEventListener('click', () => {
        if (replaceWith.value === '' || replaceThis.value === '') {
            alert('Incomplete Information!');
            return;
        }
        textArea.textContent = textArea.textContent.replaceAll(replaceThis.value, replaceWith.value);
    });

    colourBtn.addEventListener('click', () => {
        if (colorname.value === '') {
            alert('Add a color name or code e.g, #000, red');
            return;
        }
        applyFormatTag(`{span color:${colorname.value}}`, '{/span}');
    });

    setfont.addEventListener('click', () => {
        if (fontSize.value === '') {
            alert('Add font size in px, e.g, 27');
            return;
        }
        applyFormatTag(`{span font-size: ${fontSize.value}px}`, '{/span}');
    });

    h1Btn.addEventListener('click', () => applyFormatTag('{h1}', '{/h1}'));
    olBtn.addEventListener('click', () => applyFormatTag('{ol}', '{/ol}'));
    ulBtn.addEventListener('click', () => applyFormatTag('{ul}', '{/ul}'));

    highlightBtn.addEventListener('click', () => {
        if (highlightColor.value === '') {
            alert('Add a color to highlight, e.g., yellow, #ff0');
            return;
        }
        applyFormatTag(`{span background-color: ${highlightColor.value}}`, '{/span}');
    });

    noteBtn.addEventListener('click', () => applyFormatTag('{note}', '{/note}'));
    funfactBtn.addEventListener('click', () => applyFormatTag('{funfact}', '{/funfact}'));
    warningBtn.addEventListener('click', () => applyFormatTag('{warning}', '{/warning}'));
    lineBtn.addEventListener('click', () => applyFormatTag('{line}', ''));

    document.addEventListener('selectionchange', () => {
        let selection = window.getSelection();
        if (!textArea.contains(selection.anchorNode)) return;
        if (!selection.rangeCount || selection.isCollapsed) {
            removeClicked();
            return;
        }
        inspectText(selection.toString());
    });
}
