export let HTMLASTtree = [];

// HTML functional parameters that belong in attributes, NOT style objects
const HTML_ATTRIBUTES = ['src', 'href', 'placeholder', 'type', 'value', 'alt', 'target', 'name'];

// Elements that never wrap text and do not require a closing tag
const SELF_CLOSING_TAGS = ["img", "link", "input", "hr", "br", "meta", "source", "track", "area", "base", "col", "embed", "param", "wbr"];

const HTML_BLOCK_LEVEL_TAGS = [
    'address', 'article', 'aside', 'blockquote', 'canvas', 'dd', 'div', 'dl',
    'fieldset', 'figcaption', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4',
    'h5', 'h6', 'header', 'hgroup', 'hr', 'main', 'menu', 'nav', 'ol', 'p', 'pre',
    'section', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'ul', 'video',
    'audio', 'details', 'dialog', 'legend', 'map', 'area', 'embed', 'iframe', 'object',
    'picture', 'summary', 'source', 'track', 'mark', 'meter', 'progress', 'ruby', 'rt',
    'rp', 'time', 'output', 'slot', 'svg', 'template', 'style', 'script', 'body', 'html',
    'head', 'title', 'button', 'input', 'img', 'link', 'meta', 'code', 'math', 'x'
];

const FLAT_TO_KEBAB_MAP = {
    'backgroundcolor': 'background-color',
    'backgroundimage': 'background-image',
    'fontsize': 'font-size',
    'fontweight': 'font-weight',
    'lineheight': 'line-height',
    'textalign': 'text-align',
    'borderradius': 'border-radius',
    'bordercolor': 'border-color',
    'borderwidth': 'border-width',
    'borderstyle': 'border-style',
    'marginleft': 'margin-left',
    'marginright': 'margin-right',
    'margintop': 'margin-top',
    'marginbottom': 'margin-bottom',
    'paddingleft': 'padding-left',
    'paddingright': 'padding-right',
    'paddingtop': 'padding-top',
    'paddingbottom': 'padding-bottom',
    'justifycontent': 'justify-content',
    'alignitems': 'align-items',
    'flexdirection': 'flex-direction',
    'flexwrap': 'flex-wrap',
    'minwidth': 'min-width',
    'maxwidth': 'max-width',
    'minheight': 'min-height',
    'maxheight': 'max-height',
    'zindex': 'z-index'
};

function elementCorrector(raw) {
    if (!raw || typeof raw !== 'string') return '';

    let rt = raw.trim();

    if (/[A-Z]/.test(rt)) {
        return rt.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
    }

    if (FLAT_TO_KEBAB_MAP[rt]) {
        return FLAT_TO_KEBAB_MAP[rt];
    }

    return rt;
}

function aggressiveHtmlIdFinder(id, depth, callback) {
    if (!Array.isArray(depth)) return null;

    for (let i = 0; i < depth.length; i++) {
        const node = depth[i];
        if (!node || typeof node !== 'object') continue;

        if (node.id === id) {
            if (typeof callback === 'function') callback(node);
            return node;
        }

        if (Array.isArray(node.children) && node.children.length > 0) {
            const found = aggressiveHtmlIdFinder(id, node.children, callback);
            if (found) return found;
        }
    }

    return null;
}

function uniqueIdGenerator() {
    const id = `${Math.floor(Math.random() * 100)}${Math.floor(Math.random() * 100)}${Math.floor(Math.random() * 100)}`;
    const cloneId = aggressiveHtmlIdFinder(id, HTMLASTtree);

    if (cloneId) {
        return uniqueIdGenerator();
    }

    return String(id);
}

export function parseHtmlStyles(stylesString, HTML_ATTRIBUTES, elementCorrector) {
    let elementId = '';
    let elementClass = '';
    let stylesObj = {};
    let attributesObj = {};

    if (!stylesString) {
        return { elementId, elementClass, stylesObj, attributesObj };
    }

    const injectPrefixToClasses = (rawClasses) => {
        return rawClasses.split(/\s+/)
            .filter(Boolean)
            .join(' ');
    };

    const attrRegex = /([a-zA-Z0-9_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let match;
    let foundHtmlAttributes = false;

    while ((match = attrRegex.exec(stylesString)) !== null) {
        foundHtmlAttributes = true;
        let key = match[1].toLowerCase();
        let val = match[2] || match[3] || '';

        if (key === 'class' || key === 'classname') {
            elementClass = injectPrefixToClasses(val);
        } else if (key === 'id') {
            elementId = val;
        } else if (key === 'style') {
            val.split(';').forEach(subItem => {
                let colonIndex = subItem.indexOf(':');
                if (colonIndex === -1) return;
                let k = subItem.substring(0, colonIndex).trim().toLowerCase();
                let v = subItem.substring(colonIndex + 1).trim();
                if (k) stylesObj[elementCorrector(k)] = v;
            });
        } else if (HTML_ATTRIBUTES.includes(key)) {
            attributesObj[key] = val;
        } else {
            let normalizedKey = elementCorrector(key);
            stylesObj[normalizedKey] = val;
        }
    }

    if (!foundHtmlAttributes) {
        let stylesArr = stylesString.split(';');

        stylesArr.forEach(item => {
            let comp = item.trim();
            if (!comp) return;

            let colonIndex = comp.indexOf(':');
            let equalIndex = comp.indexOf('=');
            let splitIndex = -1;

            if (colonIndex !== -1 && equalIndex !== -1) {
                splitIndex = Math.min(colonIndex, equalIndex);
            } else {
                splitIndex = colonIndex !== -1 ? colonIndex : equalIndex;
            }

            if (splitIndex === -1) return;

            let key = comp.substring(0, splitIndex).trim().toLowerCase();
            let val = comp.substring(splitIndex + 1).trim();

            if (key === 'class' || key === 'classname') {
                elementClass = injectPrefixToClasses(val);
            } else if (key === 'id') {
                elementId = val;
            } else if (HTML_ATTRIBUTES.includes(key)) {
                attributesObj[key] = val;
            } else {
                let normalizedKey = elementCorrector(key);
                stylesObj[normalizedKey] = val;
            }
        });
    }

    return { elementId, elementClass, stylesObj, attributesObj };
}

export function htmlToObjectConverter(index, rawText, hasMotherHouse, homeless = true, containerTagName = '') {
    if (homeless) {
        HTMLASTtree.length = 0;
    }

    let insideText = '';
    let motherHouse = hasMotherHouse
        ? (typeof hasMotherHouse === 'string' ? [] : hasMotherHouse)
        : HTMLASTtree;

    while (index < rawText.length) {
        if (rawText.startsWith('<!--', index)) {
            let endComment = rawText.indexOf('-->', index + 4);
            if (endComment !== -1) {
                index = endComment + 3;
                continue;
            }
        }

        if (rawText[index] === '<') {
            let endTag = rawText.indexOf('>', index + 1);
            if (endTag === -1) {
                insideText += rawText.slice(index);
                break;
            }

            let tagSlice = rawText.slice(index + 1, endTag);
            let trimmed = tagSlice.trim();

            if (!trimmed) {
                index = endTag + 1;
                continue;
            }

            let isClosing = trimmed.startsWith('/');
            let isComment = trimmed.startsWith('!--');
            let isDoctype = trimmed.toLowerCase().startsWith('!doctype');

            if (isComment || isDoctype) {
                index = endTag + 1;
                continue;
            }

            let tagNameMatch = trimmed.match(/^\/??([a-zA-Z0-9:-]+)/);
            if (!tagNameMatch) {
                index = endTag + 1;
                continue;
            }

            let tagName = tagNameMatch[1].toLowerCase();
            let attributeText = trimmed.slice(tagNameMatch[0].length).trim();
            let isSelfClosing = /\/\s*$/.test(attributeText) || /\/\s*$/.test(trimmed);

            if (insideText !== '') {
                motherHouse.push({
                    elename: 'span',
                    id: uniqueIdGenerator(),
                    styles: '',
                    type: 'system',
                    children: [insideText]
                });
                insideText = '';
            }

            if (isClosing) {
                if (containerTagName && tagName === containerTagName.toLowerCase()) {
                    return endTag + 1;
                }

                index = endTag + 1;
                continue;
            }

            let { elementId, elementClass, stylesObj, attributesObj } = parseHtmlStyles(
                attributeText,
                HTML_ATTRIBUTES,
                elementCorrector
            );

            let node = {
                elename: tagName,
                identity: elementId,
                id: uniqueIdGenerator(),
                class: elementClass,
                attributes: attributesObj,
                styles: stylesObj,
                type: 'original',
                children: []
            };

            motherHouse.push(node);

            if (!SELF_CLOSING_TAGS.includes(tagName) && !isSelfClosing) {
                let oldIndex = index;
                let newIndex = htmlToObjectConverter(endTag + 1, rawText, node.children, false, tagName);

                if (newIndex <= oldIndex) {
                    index = oldIndex + 1;
                } else {
                    index = newIndex;
                }
            } else {
                index = endTag + 1;
            }

            continue;
        }

        insideText += rawText[index];
        index++;
    }

    if (insideText !== '') {
        motherHouse.push({
            elename: 'span',
            id: uniqueIdGenerator(),
            styles: '',
            type: 'system',
            children: [insideText]
        });
    }

    return index;
}

export function fillHtmlCommonElements(rawText) {
    const selfClosingTags = ["img", "link", "input", "hr", "br", "meta", "source", "track", "area", "base", "col", "embed", "param", "wbr"];
    const containersAllowingParagraphs = ['root', 'body', 'div', 'section', 'main', 'header', 'footer'];

    const state = {
        index: 0,
        paper: '',
        insideParagraph: false,
        tagStack: []
    };

    function tagInvestigator() {
        if (rawText[state.index] !== '<') return null;

        let fullTag = '';
        for (let i = state.index; i < rawText.length; i++) {
            fullTag += rawText[i];
            if (rawText[i] === '>') break;
        }

        let content = fullTag.slice(1, -1).trim();
        if (!content) return null;

        let isClosing = content.startsWith('/');
        let tagToken = content.replace(/^\//, '').trim().split(/\s+/)[0];
        let tagName = tagToken.toLowerCase();
        let elelabel = HTML_BLOCK_LEVEL_TAGS.includes(tagName) ? 'blockLevelTag' : 'inlineTag';

        return { tagName, eletype: isClosing ? 'closing' : 'opening', elelabel, fullTag, toSkip: fullTag.length };
    }

    while (state.index < rawText.length) {
        let char = rawText[state.index];

        if (char === '<') {
            let tagInfo = tagInvestigator();
            if (tagInfo) {
                if (tagInfo.elelabel === 'blockLevelTag') {
                    if (state.insideParagraph) {
                        state.paper += '</p>';
                        state.insideParagraph = false;
                    }

                    if (tagInfo.eletype === 'opening' && !selfClosingTags.includes(tagInfo.tagName)) {
                        state.tagStack.push(tagInfo.tagName);
                    } else if (tagInfo.eletype === 'closing') {
                        if (state.tagStack[state.tagStack.length - 1] === tagInfo.tagName) {
                            state.tagStack.pop();
                        }
                    }

                    state.paper += tagInfo.fullTag;
                    state.index += tagInfo.toSkip;
                    continue;
                }

                if (tagInfo.eletype === 'opening' && !selfClosingTags.includes(tagInfo.tagName)) {
                    let currentParent = state.tagStack[state.tagStack.length - 1] || 'root';
                    let isParentValidForParagraph = containersAllowingParagraphs.includes(currentParent);

                    if (!state.insideParagraph && isParentValidForParagraph) {
                        state.paper += '<p>';
                        state.insideParagraph = true;
                    }
                }

                state.paper += tagInfo.fullTag;
                state.index += tagInfo.toSkip;
                continue;
            }
        }

        let currentParent = state.tagStack[state.tagStack.length - 1] || 'root';
        let isParentValidForParagraph = containersAllowingParagraphs.includes(currentParent);

        if (char.trim() !== '' && !state.insideParagraph && isParentValidForParagraph) {
            state.paper += '<p>';
            state.insideParagraph = true;
        }

        state.paper += char;
        state.index++;
    }

    if (state.insideParagraph) {
        state.paper += '</p>';
    }

    return state.paper;
}

export function fillHtmlPelements(rawText) {
    const rawTextArray = rawText.replace(/<!--([\s\S]*?)-->/g, '').split('\n');
    const polishedRawTextVersion = [];
    const blockedFormatKeys = ['x', 'code', 'math', 'script', 'style', 'pre'];

    let insideBlockedArea = false;
    let currentBlockKey = null;

    for (let i = 0; i < rawTextArray.length; i++) {
        let sentence = rawTextArray[i];
        let trimmed = sentence.trim();

        if (trimmed === '') {
            polishedRawTextVersion.push(sentence);
            continue;
        }

        if (!insideBlockedArea) {
            for (let key of blockedFormatKeys) {
                let openRegex = new RegExp(`\\<${key}(\\s|\\>)`, 'i');
                if (openRegex.test(sentence)) {
                    insideBlockedArea = true;
                    currentBlockKey = key;
                    break;
                }
            }
        }

        if (insideBlockedArea) {
            polishedRawTextVersion.push(sentence);
            let closeRegex = new RegExp(`\\</${currentBlockKey}\\>`, 'i');
            if (closeRegex.test(sentence)) {
                insideBlockedArea = false;
                currentBlockKey = null;
            }
            continue;
        }

        const tagExtractRegex = /<\/?([a-zA-Z0-9:-]+)/g;
        let match;
        let containsAnyBlockLevelTag = false;

        while ((match = tagExtractRegex.exec(sentence)) !== null) {
            let extractedTagName = match[1].toLowerCase();
            if (HTML_BLOCK_LEVEL_TAGS.includes(extractedTagName)) {
                containsAnyBlockLevelTag = true;
                break;
            }
        }

        if (containsAnyBlockLevelTag) {
            polishedRawTextVersion.push(sentence);
        } else {
            polishedRawTextVersion.push(`<p>${sentence}</p>`);
        }
    }

    return polishedRawTextVersion.join('\n');
}

export function htmlToStringConverter(array) {
    if (!array || !Array.isArray(array)) return '';

    let paper = '';
    const selfClosingTags = ["img", "link", "input", "hr", "br", "meta", "source", "track", "area", "base", "col", "embed", "param", "wbr"];

    for (let i = 0; i < array.length; i++) {
        const node = array[i];

        if (typeof node === 'string') {
            paper += node;
        } else if (node.type === 'text') {
            paper += node.value || node.content || '';
        } else if (node.type === 'original') {
            let elementTagName = node.elename;
            let propertiesString = '';

            const sanitizeValue = (val) => {
                let str = String(val);
                if ((str.startsWith('"') && str.endsWith('"')) || (str.startsWith("'") && str.endsWith("'"))) {
                    return str;
                }
                return str.includes(' ') ? `"${str}"` : str;
            };

            if (node.identity && node.identity !== '') {
                propertiesString += ` id=${sanitizeValue(node.identity)}`;
            }
            if (node.class && node.class !== '') {
                propertiesString += ` class=${sanitizeValue(node.class)}`;
            }
            if (node.styles && typeof node.styles === 'object') {
                for (const [prop, sty] of Object.entries(node.styles)) {
                    if (sty !== undefined && sty !== null) {
                        propertiesString += ` ${prop}=${sanitizeValue(sty)}`;
                    }
                }
            }
            if (node.attributes && typeof node.attributes === 'object') {
                for (const [prop, attr] of Object.entries(node.attributes)) {
                    if (attr !== undefined && attr !== null) {
                        propertiesString += ` ${prop}=${sanitizeValue(attr)}`;
                    }
                }
            }

            paper += `<${elementTagName}${propertiesString}>`;
            const isSelfClosing = selfClosingTags.includes(elementTagName.toLowerCase());
            if (!isSelfClosing && node.children && node.children.length !== 0) {
                paper += htmlToStringConverter(node.children);
            }
            if (!isSelfClosing) {
                paper += `</${elementTagName}>`;
            }
        } else if (node.type === 'system') {
            if (node.children && Array.isArray(node.children)) {
                paper += htmlToStringConverter(node.children);
            }
        }
    }

    return paper;
}

export function htmlDeepDiver(targetArr, container) {
    if (!container || !Array.isArray(targetArr)) return;

    for (let i = 0; i < targetArr.length; i++) {
        let mainObj = targetArr[i];

        if (typeof mainObj === 'string') {
            container.appendChild(document.createTextNode(mainObj));
            continue;
        }

        let element = document.createElement(mainObj.elename);

        if (mainObj.identity && mainObj.identity !== '') {
            element.id = mainObj.identity;
        } else if (mainObj.id && mainObj.id !== '') {
            element.id = mainObj.id;
        }

        if (mainObj.class && mainObj.class !== '') {
            const classArr = mainObj.class.split(' ');
            classArr.forEach(cla => {
                element.classList.add(cla);
            });
        }

        if (mainObj.attributes && typeof mainObj.attributes === 'object') {
            for (const [attrName, attrValue] of Object.entries(mainObj.attributes)) {
                element.setAttribute(attrName, attrValue);
            }
        }

        if (mainObj.styles && typeof mainObj.styles === 'object') {
            for (const [prop, sty] of Object.entries(mainObj.styles)) {
                if (sty) element.style[prop] = sty;
            }
        }

        if (Array.isArray(mainObj.children) && mainObj.children.length > 0) {
            htmlDeepDiver(mainObj.children, element);
        }

        container.appendChild(element);
    }
}
