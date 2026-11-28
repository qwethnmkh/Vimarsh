export let ASTtree = [];

// HTML functional parameters that belong in attributes, NOT style objects
const HTML_ATTRIBUTES = ['src', 'href', 'placeholder', 'type', 'value', 'alt', 'target', 'name'];

// Elements that never wrap text and do not require a closing {/tag}
const SELF_CLOSING_TAGS = ["img", "link", "input", "hr", "br"];

/**
 * Utility to parse raw VDML style strings into HTML attributes and style objects.
 * Flawlessly preserves URLs containing ':' and '=' using Ramdas's Math.min anchor strategy.
 */
export function parseVdmlStyles(stylesString, HTML_ATTRIBUTES, elementCorrector) {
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

    // 1. HTML Attribute Scanner Mode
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

    // 2. Original Native Shorthand Fallback Mode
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

/**
 * Main VDML to Object AST Converter (Unified & Streamlined)
 */
export function vdmlToObjectConverter(index, rawText, hasMotherHouse, homeless = true, containerTagName = '') {
    if (homeless) {
        ASTtree.length = 0; 
    }
    
    let elename = '';
    let insideText = '';
    let styles = '';
    let type = 'original';

    let closingElename = '';
    let frameTagName = containerTagName;
    let closeTagStartIndex = 0;

    let isInsideOpenTag = false;
    let isInsideCloseTag = false;
    let isInsideElement = !homeless; 
    let isInsideStyle = false;
    let isHomeless = homeless;
    
    let motherHouse = hasMotherHouse 
        ? (typeof hasMotherHouse === "string" ? agressiveIdFinder(hasMotherHouse, ASTtree) : hasMotherHouse)
        : ASTtree;

    // SINGLE SOURCE OF TRUTH: All raw data formats go here
    const blockedareaFormats = ["code", "pre", "style", "script", "math", "x"];;

    while (index < rawText.length) {
        let char = rawText[index];

        // STATE 1: Open tag bracket encountered
        if ((homeless || isInsideElement) && char === "{" && rawText[index + 1] !== "/") {
            if (insideText !== '') {
                motherHouse.push({
                    elename: 'span', id: uniqueIdGenerator(), styles: '', type: 'system', children: [insideText]
                });
            }
            insideText = ''; 
            isHomeless = false;
            isInsideOpenTag = true;
            isInsideCloseTag = false;
            isInsideStyle = false;
            isInsideElement = false;
            index++;
            continue;
        } 
        
        // STATE 2: Space delimiter switching context into properties zone
        else if (isInsideOpenTag && char === " " && !isInsideStyle) {
            isInsideStyle = true;
            index++;
            continue;
        } 
        
        // STATE 3: Compilation of Open Tag -> Execute Element Processing
        else if (isInsideOpenTag && char === "}") {
            isInsideOpenTag = false;
            isInsideStyle = false;

            elename = elename.trim();
            if (elename.endsWith('/')) {
                elename = elename.slice(0, -1).trim();
            }

            let cleanName = elename.toLowerCase();

            if (!elename || cleanName.startsWith('!') || cleanName.startsWith('?')) {
                isInsideElement = !homeless;
                isHomeless = homeless;
                elename = '';
                styles = '';
                index++;
                continue;
            }

            let { elementId, elementClass, stylesObj, attributesObj } = parseVdmlStyles(
                styles, 
                HTML_ATTRIBUTES, 
                elementCorrector
            );

            let childrenArray = [];

            if (elename === 'script') {
                elename = "x";
            }
            
            motherHouse.push({
                elename: elename, 
                identity: elementId, 
                id: uniqueIdGenerator(),
                class: elementClass, 
                attributes: attributesObj, 
                styles: stylesObj, 
                type: type,
                children: childrenArray
            });

            index++;
            
            // =================================================================
            // UNIFIED FORMAT SHIELD: Dynamic intercept for all blocked formats
            // =================================================================
            if (blockedareaFormats.includes(cleanName)) {
                let closeTagMarker = `{/${cleanName}}`;
                let endOfBlockIndex = rawText.toLowerCase().indexOf(closeTagMarker, index);
                
                if (endOfBlockIndex !== -1) {
                    let rawInnerContent = rawText.slice(index, endOfBlockIndex);
                    if (rawInnerContent !== '') {
                        childrenArray.push(rawInnerContent);
                    }
                    index = endOfBlockIndex + closeTagMarker.length;
                } else {
                    let rawInnerContent = rawText.slice(index);
                    if (rawInnerContent !== '') {
                        childrenArray.push(rawInnerContent);
                    }
                    index = rawText.length;
                }
            } 
            // Standard Recursive Branching for nested elements
            else if (!SELF_CLOSING_TAGS.includes(cleanName)) {
                let oldIndex = index;
                let newIndex = vdmlToObjectConverter(index, rawText, childrenArray, false, cleanName);
                
                if (newIndex <= oldIndex) {
                    index = oldIndex + 1;
                } else {
                    index = newIndex;
                }
            }
            
            // System context resets
            isInsideElement = !homeless;
            isHomeless = homeless; 
            isInsideOpenTag = false;  
            isInsideCloseTag = false; 
            elename = '';
            styles = '';
            
            continue; 
        }
        
        // STATE 4: Structural escape hit inner closing tag identifier {/
        else if (isInsideElement && char === "{" && rawText[index + 1] === "/") {
            isInsideCloseTag = true;
            isInsideElement = false;
            closingElename = ''; 
            closeTagStartIndex = index; 

            if (insideText !== '') {
                motherHouse.push({
                    elename: 'span', id: uniqueIdGenerator(), type: 'system', children: [insideText]
                });
            }
            insideText = '';
            index += 2; 
            continue;
        } 
        
        // STATE 5: Leaving recursion frame gracefully via matching close configuration
        else if (isInsideCloseTag && char === "}") {
            if (homeless) {
                isInsideCloseTag = false;
                isInsideElement = true;
                index++;
                continue;
            }

            let cleanCloseName = closingElename.trim().toLowerCase();
            let cleanOpenName = frameTagName.trim().toLowerCase();

            if (cleanCloseName === cleanOpenName) {
                return index + 1; 
            } else {
                return closeTagStartIndex;
            }
        } 

        // --- CHARACTER ACCUMULATOR ZONE ---
        if (isHomeless && char !== "{") {
            insideText += char;
        } else if (isInsideOpenTag && !isInsideStyle && char !== "}" && char !== "{" && char !== "/") {
            elename += char;
        } else if (isInsideStyle && isInsideOpenTag && char !== "}") {
            styles += char;
        } else if (isInsideCloseTag && char !== "}" && char !== "{" && char !== "/") {
            closingElename += char;
        } else if (isInsideElement && char !== "{") {
            insideText += char;
        }
        
        index++;
    }

    if (insideText !== '') {
        motherHouse.push({
            elename: 'span', id: uniqueIdGenerator(), styles: '', type: 'system', children: [insideText]
        });
    }
    
    return index;
}


// This dictionary is now EXCLUSIVELY used for entirely flat lowercase properties.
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

/**
 * Executes a strict 3-tier casing normalization pipeline based on Ramdas's specification.
 * @param {string} raw - The raw attribute key token.
 * @returns {string} The final browser-ready inline CSS property.
 */
function elementCorrector(raw) {
    if (!raw || typeof raw !== 'string') return '';

    // Guard against stray spaces
    let rt = raw.trim();

    // 1. CAMELCASE CHECK: If it contains any uppercase letters, handle it instantly
    if (/[A-Z]/.test(rt)) {
        // Automatically inject hyphens and force lower case regardless of dictionary inclusion
        return rt.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
    }

    // 2. DICTIONARY CHECK: It's lowercase or hyphenated. Check our flat text error healer map
    if (FLAT_TO_KEBAB_MAP[rt]) {
        return FLAT_TO_KEBAB_MAP[rt];
    }

    // 3. FALLBACK: If it's hyphen-case or a flat lowercase word not in the dictionary, leave it as is
    return rt;
}

function uniqueIdGenerator() {
    const id1 = Math.floor(Math.random() * 100);
    const id2 = Math.floor(Math.random() * 100);
    const id3 = Math.floor(Math.random() * 100);
    const id = `${id1}${id2}${id3}`;
    const cloneId = agressiveIdFinder(id, ASTtree);

    if (cloneId) {
        return uniqueIdGenerator(); // FIX: Must return the value of the recursive call!
    }

    return String(id);
}

 // The official and custom block level tags those create blocks in the plain body.
    const blockLevelTags = [
        "address", "article", "aside", "blockquote", "canvas", "dd", "div", "dl",
        "fieldset", "figcaption", "figure", "footer", "form", "h1", "h2", "h3", "h4",
        "h5", "h6", "header", "hgroup", "hr", "main", "mark", "menu", "menuitem",
        "meter", "nav", "noscript", "ol", "output", "p", "panel", "picture", "popover",
        "pre", "progress", "rp", "rt", "rtc", "ruby", "search", "section", "source",
        "summary", "table", "tbody", "td", "tfoot", "th", "thead", "time", "tr", "track",
        "ul", "video", "audio", "details", "dialog", "legend", "map", "area", "embed",
        "iframe", "object", "base", "wbr", "bdi", "bdo", "cite", "dfn", "kbd", "samp",
        "var", "small", "sub", "sup", "data", "card", "chip", "badge", "avatar",
        "toolbar", "tablist", "tab", "tabpanel", "accordion", "expander", "modal",
        "toast", "tooltip", "note", "funfact", "warning", "button", "html", "title",
        "head", "body", "script", "style", "input", "link", "img", "code", "math",
        "x", "template", "slot", "svg", "colgroup", "col", "label", "optgroup",
        "option", "select", "textarea", "meta", "frameset", "frame"
    ];

    //These tags don't need specific closing tags.
    const selfClosingTags = ["img", "link", "input", "hr", "br"];

    const containersAllowingParagraphs = ["root", "body", "div", "section", "main", "header", "footer"];

    // THE SHIELDS: Characters inside these tags bypass all layout formatting rules entirely
    //The texts inside these tags remain plain texts forever. The compiler will read and then skip the texts inside these tags.
    const blockedFormatKeys = ["code", "pre", "style", "script", "math", "x"];


export function fillCommonElements(rawText) {
    const state = {
        index: 0,
        paper: '',
        insideParagraph: false,
        insideRawBlock: null, // Tracks if we are trapped inside an unparseable block (e.g., 'code')
        tagStack: [] 
    };

   

    function tagInvestigator() {
        //If the current index is not "{", then stop.
        if (rawText[state.index] !== "{") return null;

        //If the current index is "{", then continue
        let fullele = ''; //e.g, {h1 id="1234"}, {p class='description'}, {div}
        for (let i = state.index; i < rawText.length; i++) {
            fullele += rawText[i];
            if (rawText[i] === "}") break;
        }

        //Gets the middle text by removing the very first character and the very last character. e.g, {h1} --> h1
        let content = fullele.slice(1, -1).trim();
        if (!content) return null;

        //Split the content by the white spaces.
        let parts = content.split(/\s+/);
        //The first one in the array is the tag name of the element
        let tagToken = parts[0];

        //If the tag name starts with /, it is a closing tag and if it does not start with /, it is an opening tag.
        let eletype = tagToken.startsWith("/") ? 'closing' : 'opening';
        //If it is a closing tag, remove the / from the start and lowercase. If it is an opening tag, just lowercase.
        let elename = eletype === 'closing' ? tagToken.slice(1).toLowerCase() : tagToken.toLowerCase();
        //Check the elename inside the blockLevelTags array, if it doesn't include inside that arary, then it is an inline tag. If it includes inside the blovkLevelTags array, it is a block level tag. 
        let elelabel = blockLevelTags.includes(elename) ? 'blockLevelTag' : 'inlineTag';

        //Now the tag is investigated.
        //Return the whole element information collection variables as object form.
        return { elename, eletype, elelabel, fullele, toSkip: fullele.length };
    }

    while (state.index < rawText.length) {
        let char = rawText[state.index];

        // ==========================================
        // PHASE 0: THE BLOCKED FORMAT KEY SHIELD
        // ==========================================
        if (state.insideRawBlock) {
            //If we are inside the blocked zone and the character is "{", then we investigate here to know that if that is the close of the blocking zone.
            if (char === "{") {
                let tagInfo = tagInvestigator();
                //If tagInvestigator function successfully ran, and the returned information shows the type of the element is 'closing' and the closing element name is the same element name which started the blocked zone, then we end(destroy) the blocked zone. 
                if (tagInfo && tagInfo.eletype === 'closing' && tagInfo.elename === state.insideRawBlock) {
                    //Officially getting out from the blocked zone
                    state.insideRawBlock = null;
                    //Clear the element name from the state memory (the name of the element name which creted the rawBlock or blocked zone)
                    state.tagStack.pop();
                    //Adding the element name(which is got by running the tagInvestigator function) to the paper.
                    state.paper += tagInfo.fullele;
                    //Also increase the index of the state object
                    state.index += tagInfo.toSkip;
                    //Continue the loop
                    continue;
                }
            }
            //If the tagInvestigator function run but it doesn't find the correct closing element that match with the opening tag, it will still stay inside the blocked zone and normally record the character onto the paper. 
            state.paper += char;
            //Normally increase the index
            state.index++;
            //Skip to the top of the loop again, continue.
            continue;
        }

        // ==========================================
        // PHASE 1: NEWLINE TRACKING SYSTEM
        // ==========================================
        if (char === "\n") {
            //Track the total number of new line (\n)
            let newlineCount = 0;
            //While the current character is the new line \n, we make the quick recording. We want to know now many new lines are there continuously. 
            while (state.index < rawText.length && rawText[state.index] === "\n") {
                //Increase the record
                newlineCount++;
                //Then, move forward.
                state.index++;
            }

            //After recording the number of continuous new lines(\n), we now check that we are inside the paragraph block.
            //If we are inside the paragraph block, and we have encountered the new lines, then we simply close the paragraph. 
            if (state.insideParagraph) {
                //Add the paragraph closing element to the paper.
                state.paper += "{/p}";
                //Now we are outside the paragraph after closing the paragraph.
                state.insideParagraph = false;
            }


            //We don't take it serious if the new lines are just 1 or 2. Because html blocks naturally add the new lines.
            //So we add a single new line and collapse the 1 to 2 new lines. 
            state.paper += "\n"; 

            //But if the the number of the count of the new lines are greater than 2, then we replace the plane new lines \n with the vdml new lines {br},
            if (newlineCount > 2) {
                //We first reduce the 2 new lines \n \n because we don't take serious it and we have already collapsed for them above.
                let virtualBreaks = newlineCount - 2;
                //Now after removing 2 \n\n, we replace all remaining \n with the vdml {br} line breaks.
                for (let b = 0; b < virtualBreaks; b++) {
                    state.paper += "{br}";
                }
                //Adding \n again to the paper because we collapsed for the first 2 \n\n with the single \n and we add another \n
                state.paper += "\n";
            }
            //We do not need to increase the index for the new lines we added on the paper because we have already increased the index while counting the total numbers of the \n.
            //Skip to the top of the main loop
            continue;
        }

        // ==========================================
        // PHASE 2: TAG ROUTING SYSTEM
        // ==========================================
        if (char === "{") {
            //As soon as we see "{", we run the tagInvestigator function 
            let tagInfo = tagInvestigator(); //This will return an object that carries the complete DNA information of the tag.

            if (tagInfo) {
                // Route Block-Level Layout Containers
                //We investigate the tag and the function says the very next place from where we are standing now is a block level tag,
                if (tagInfo.elelabel === 'blockLevelTag') {
                    //If we are inside the paragraph block, we close the paragraph here and exit from the paragraph state.
                    if (state.insideParagraph) {
                        state.paper += "{/p}";
                        state.insideParagraph = false;
                    }

                    //And after doing the first check and closing the {/p} tag if we are inside the paragraph, we are now ready to move to check this current element.
                    //If the type of the element is 'opening' tag,
                    if (tagInfo.eletype === 'opening') {
                        //If that element is a self closing tag like {img}, we don't need to record the element name to match a closing tag later.
                        //And if the element is not a self closing tag and it require a closing tag like {h1}{/h1}, we have to record that element name so, later if we found another closing tag, we tell oh this element opened earlier and closing now.
                        if (!selfClosingTags.includes(tagInfo.elename)) {
                            //We record the element name to the state object which is located at the top of this function.
                            state.tagStack.push(tagInfo.elename);
                            //And if this element tag also include in the blockedFormatKeys array, we also record the element name inside state block as we are inside raw block.
                            if (blockedFormatKeys.includes(tagInfo.elename)) {
                                state.insideRawBlock = tagInfo.elename;
                            }
                        }
                    } //If the type of the element is 'closing' tag,
                    else if (tagInfo.eletype === 'closing') {
                        //Then we check the element name list inside the state object. If the current closing element name matches with the latest(last, or a moment before) opened element name, we pop it from the list because we closed that element now.
                        if (state.tagStack[state.tagStack.length - 1] === tagInfo.elename) {
                            state.tagStack.pop(); 
                        }
                    }

                    //We paste the element name on the paper, no matter it is opening or closing.
                    state.paper += tagInfo.fullele;
                    //We skip the index. If the full element name {h1} is 4 characters long, the index will be skipped 4 characters.
                    state.index += tagInfo.toSkip;


                    //Skip to the top of the loop again. 
                    continue;
                }


                
                //If the element we are investigating is not the block level tag and it is an inline tag, 
                // FIXED: Route Inline Elements to prevent them from falling into Phase 3 text checks
                if (tagInfo.elelabel === 'inlineTag') {
                    // Only start a paragraph for text-heavy opening tags (e.g., span, b, i, a) 
                    // and skip standalone void tags (e.g., br)
                    if (tagInfo.eletype === 'opening' && !selfClosingTags.includes(tagInfo.elename)) {
                        //We find the latest opened element that we are in. If the state object doesn't have any element name holded, it means we are in the plain text area space. So we set the parent "root" because we are at the root level. Or if the state object is holding any element name, that means we are inside that latest element and we are not in the root and that element is the current element. 
                        let currentParent = state.tagStack[state.tagStack.length - 1] || "root";
                        //After that, we check that is this element allow the paragraph tags {p}{/p} inside its body or not by simply checking is the element includes inside the containerAllowingParagraphs array. 
                        let isParentValidForParagraph = containersAllowingParagraphs.includes(currentParent);

                        //If we are not already inside a paragraph and the container we are sitting in allows the {p}{/p} tags inside its body,
                        if (!state.insideParagraph && isParentValidForParagraph) {
                            //We place the opening paragraph onto the paper. 
                            state.paper += "{p}";
                            //So we are inside the paragraph so the insideParagraph is setted to true
                            state.insideParagraph = true;
                        }
                    }


                    state.paper += tagInfo.fullele;
                    state.index += tagInfo.toSkip;
                    continue; // Prevents the raw "{" from processing in Phase 3
                }
            }
        }

        // ==========================================
        // PHASE 3: AUTOMATIC PARAGRAPH INJECTION
        // ==========================================
        let currentParent = state.tagStack[state.tagStack.length - 1] || "root";
        let isParentValidForParagraph = containersAllowingParagraphs.includes(currentParent);

        //If the current character is not an empty string "" and it is not a white space " " and we are not already inside a paragraph and the parent container where we are standing now allows the {p} paragraph tags inside its body,
        if (char.trim() !== "" && !state.insideParagraph && isParentValidForParagraph) {
            //We place the {p} tag onto the paper.
            state.paper += "{p}";
            //So we are now inside the paragraph.
            state.insideParagraph = true;
        }

        //We keep recording the character
        state.paper += char;
        //Increase the index +1 +1
        state.index++;
        //The while loop ends here, go to the top of the loop automitically.
    }

    //After finishing the main while loop, it means we are at the end of the text area, and all the texts are finished.
    //So if we are inside the paragraph, we close the paragraph automitically.
    if (state.insideParagraph) {
        state.paper += "{/p}";
    }

    //We return the paper we made.
    return state.paper;
}

export function fillPelements(rawText) {
    // 1. Clean out comments right away
    rawText = rawText.replace(/{!--[\s\S]*?--}/g, '');
    const rawTextArray = rawText.split('\n');
    let polishedRawTextVersion = [];

    const blockLevelTags = [
        "h1", "h2", "h3", "h4", "h5", "h6",
        "ol", "ul", "li", "blockquote", "line", "hr", 
        "table", "thead", "tbody", "tfoot", "tr", "th", "td", 
        "caption", "note", "funfact", "warning", "code", 'pre', "img", "div", "p", "x", "block",
        "section", "nav", "header", "footer", "main", "aside", "article", "form", "button", 'details', 'figure', 'fieldset',
        'html', 'title', 'head', 'body', 'script', 'style', "input"
    ];

    let blockedFormatKeys = ['x', 'code', 'math', 'script', '*']; // Added script to blocked items natively

    let insideBlockedArea = false;
    let currentBlockKey = null;

    for (let i = 0; i < rawTextArray.length; i++) {
        let sentence = rawTextArray[i];
        let trimmed = sentence.trim();

        // Pass empty lines straight through
        if (trimmed === '') {
            polishedRawTextVersion.push(sentence);
            continue; 
        }

        // --- STEP 1: SCANNERS FOR LITERAL BLOCKS (Handles attributes elegantly) ---
        if (!insideBlockedArea) {
            // Check if ANY blocked key opens on this line (e.g., {code class="js"} or {script})
            for (let key of blockedFormatKeys) {
                let openRegex = new RegExp(`\\{${key}(\\s|\\})`, 'i');
                if (openRegex.test(sentence)) {
                    insideBlockedArea = true;
                    currentBlockKey = key;
                    break;
                }
            }
        }

        // If we are currently inside an active literal zone, protect the line
        if (insideBlockedArea) {
            // Special treatment for script tags: auto-shield them inside custom literal {x} frames
            if (currentBlockKey === 'script') {
                polishedRawTextVersion.push(`{x}${sentence}{/x}`);
            } else {
                polishedRawTextVersion.push(sentence);
            }

            // Check if the current literal zone closes on this exact line
            let closeRegex = new RegExp(`\\{\\/${currentBlockKey}\\}`, 'i');
            if (closeRegex.test(sentence)) {
                insideBlockedArea = false;
                currentBlockKey = null;
            }
            continue; // Safely skip parsing other formatting rules for this line
        }

        // --- STEP 2: GLOBAL TAG MATCHING FOR HYBRID LINES ---
        // Match tag formats explicitly, excluding structural control characters like slashes
        const tagExtractRegex = /\{(?:\/)?([a-zA-Z0-9_-]+)/g;
        let match;
        let containsAnyBlockLevelTag = false;

        // Extract and evaluate EVERY single tag present across the sentence string
        while ((match = tagExtractRegex.exec(sentence)) !== null) {
            let extractedTagName = match[1].toLowerCase();
            if (blockLevelTags.includes(extractedTagName)) {
                containsAnyBlockLevelTag = true;
                break; // One block tag found is enough to protect the line from paragraphing
            }
        }

        // --- STEP 3: FINAL EVALUATION ---
        if (containsAnyBlockLevelTag) {
            polishedRawTextVersion.push(sentence);
        } else {
            polishedRawTextVersion.push(`{p}${sentence}{/p}`);
        }
    }

    return polishedRawTextVersion.join('\n');
}

export function agressiveIdFinder(id, depth, callback) {
    for (let i = 0; i < depth.length; i++) {
        if (depth[i].id === id) {
            if (callback && typeof callback === 'function') {
                callback(depth[i]);
            }
            return depth[i];
        }

        if (depth[i].children && depth[i].children.length > 0) {
            for (let j = 0; j < depth[i].children.length; j++) {
            let childDepth = depth[i].children[j];
            if (typeof childDepth === 'object') {
                if (callback && typeof callback === 'function') {
                    let foundObj = agressiveIdFinder(id, depth[i].children, callback);

                    if (foundObj) {
                        return foundObj
                    }
                } else if (!callback) {
                    let foundObj = agressiveIdFinder(id, depth[i].children, null);

                    if (foundObj) {
                        return foundObj;
                    }
                }
            }
        }
        }
    }
    return null;
}

export function agressiveDeepDiver(targetArr, container) {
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
            const classArr = mainObj.class.split(" ");
            classArr.forEach(cla => {
                element.classList.add(cla);
            })
        }
        
        // 1. DYNAMIC ATTRIBUTE SETTING: Apply src, href, placeholder, etc.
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
        
        // Process children normally (Self-closing elements will naturally have an empty array)
        if (Array.isArray(mainObj.children) && mainObj.children.length > 0) {
            agressiveDeepDiver(mainObj.children, element);
        }

        container.appendChild(element);
    }
}

/**
 * Converts your Abstract Syntax Tree (AST) array back into a raw VDML markup string.
 * @param {Array} array - The targeted AST node collection array.
 * @returns {string} Compiled clean markup text.
 */
export function objectToVDMLConverter(array) {
    if (!array || !Array.isArray(array)) {
        console.log('Target Array Not found or invalid!');
        return '';
    }

    let paper = '';
    const selfClosingTags = ["img", "link", "input", "hr", "br"];

    for (let i = 0; i < array.length; i++) {
        const node = array[i];

        // 1. Handling Plain Primitive Strings
        if (typeof node === 'string') {
            // LIVE LEAK SHIELD: If a raw structural closing tag leaked into the data array,
            // ignore it completely. The generator must control element closure strictly from tree depth.
            if (node.trim().startsWith('{/') && node.trim().endsWith('}')) {
                continue;
            }
            paper += node;
        } 
        
        // 2. FIXED: Handling Explicit Object-Based Text Nodes from Live UI Mutators
        else if (node.type === 'text') {
            paper += node.value || node.content || '';
        }

        // 3. Handling Original User Layout Elements
        else if (node.type === 'original') {
            let elementTagName = node.elename;
            let elementClosing = `{/${elementTagName}}`;
            let propertySegments = [];

            const sanitizeValue = (val) => {
                let str = String(val);
                if ((str.startsWith('"') && str.endsWith('"')) || (str.startsWith("'") && str.endsWith("'"))) {
                    return str; 
                }
                return str.includes(' ') ? `"${str}"` : str;
            };

            // Process Core Structural Properties
            if (node.identity && node.identity !== '') {
                propertySegments.push(`id=${sanitizeValue(node.identity)}`);
            }
            if (node.class && node.class !== '') {
                propertySegments.push(`class=${sanitizeValue(node.class)}`);
            }

            // Process Inline Styles (Colon Separated)
            if (node.styles && typeof node.styles === 'object') {
                for (const [prop, sty] of Object.entries(node.styles)) {
                    if (sty !== undefined && sty !== null) {
                        propertySegments.push(`${prop}=${sanitizeValue(sty)}`);
                    }
                }
            }

            // Process Custom Attributes (Equal Separated)
            if (node.attributes && typeof node.attributes === 'object') {
                for (const [prop, attr] of Object.entries(node.attributes)) {
                    if (attr !== undefined && attr !== null) {
                        if (prop.toLowerCase() === 'id' || prop.toLowerCase() === 'class') continue;
                        propertySegments.push(`${prop}=${sanitizeValue(attr)}`);
                    }
                }
            }

            // Assemble Tag Signature
            let propertiesString = propertySegments.length > 0 ? ' ' + propertySegments.join('; ') : '';
            let elementOpenTag = `{${elementTagName}${propertiesString}}`;
            paper += elementOpenTag;

            // Determine whether this element is a void/self-closing tag
            const isSelfClosing = selfClosingTags.includes(elementTagName.toLowerCase());

            // Process Deep Nesting Recursively only for non-self-closing elements
            if (!isSelfClosing && node.children && node.children.length !== 0) {
                paper += objectToVDMLConverter(node.children);
            }

            // Safe Self-Closing Enforcement
            if (!isSelfClosing) {
                paper += elementClosing;
            }
        } 
        
        // 4. Bypassing System Wrappers cleanly
        else if (node.type === 'system') {
            if (node.children && Array.isArray(node.children)) {
                paper += objectToVDMLConverter(node.children);
            }
        }
    }

    return paper;
}