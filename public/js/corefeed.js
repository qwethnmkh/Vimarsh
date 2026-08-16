const logoArea = document.querySelector(".logo-area");
const topBar = document.querySelector(".top-bar");
const search = document.getElementById("search");
const feedArea = document.querySelector(".feed-area");
const firstFeed = document.querySelector(".first-feed");
const secondFeed = document.querySelector(".second-feed");
const thirdFeed = document.querySelector(".third-feed");
const fourthFeed = document.querySelector(".fourth-feed");
const readArea = document.querySelector(".read-area");
const tabs = document.querySelector(".tabs");
const documentArea = document.querySelector('.documentView');
const exitBtn = document.getElementById("exit");
const backBtn = document.getElementById("back");
const nextBtn = document.getElementById("next");
const ShowtopicName = document.getElementById("topicName");
const topicsTab = document.getElementById('topic-tab');
const frameworksTab = document.getElementById('frameworks-tab');
const contentArea = document.querySelector('.contentArea');
const documentView = document.querySelector('.documentView');
const showParentName = document.querySelector('.showParentName');

export let currentLayer = null; //The current layer
let openTabsArr = [];
let parentName = null; //The name of the parent element of the current layer.
let parentIdentity = null; //The parent element of the current layer


//Page load time
const pageLoadTime = Date.now();
console.log("You loaded the page at Unix Epoch time ", pageLoadTime);

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        const hoursElapsed = (Date.now() - pageLoadTime) / (1000 * 60 * 60);

        if (hoursElapsed > 48) {
            window.location.reload();
        }
    }
})


//By resetting the innerHtmls of the loaded containers, it is helping the system stay fresh
function resetViews() {
    firstFeed.innerHTML = '';
    secondFeed.innerHTML = '';
    contentArea.innerHTML = '';
    documentView.innerHTML = '';
    tabs.innerHTML = '';
    fourthFeed.innerHTML = ''; // Add this line here
}

            
            
            async function getFields() {
                const fieldsReq = await fetch("/get-fields");
                const fields = await fieldsReq.json();
                console.log(fields);
                if (fields.length <= 0) {
                    firstFeed.textContent = "Empty Database!";
                    return;
                }
                
                //For the memory efficiency
                resetViews();

                firstFeed.classList.remove('hidden');
                secondFeed.classList.add('hidden');
                readArea.classList.add('hidden');
                thirdFeed.classList.add('hidden');
                
                currentLayer = 0;
                parentName = 'field';
                parentIdentity = 'no-parent';
                feedArea.setAttribute('data-layer', currentLayer);
                feedArea.setAttribute('data-type', 'field');
                feedArea.setAttribute('data-parentIdentity', parentIdentity);
                showParentName.textContent = "";

                fields.forEach(field => {
                    const div = document.createElement('div');
                    div.classList.add("field");
                    div.textContent = field.displayName;
                    div.setAttribute('data-id', field._id);
                    div.setAttribute('data-name', field.displayName);
                    div.setAttribute('data-layer', field.layer);
                    firstFeed.appendChild(div);
                });
            }
            
            
            document.addEventListener("DOMContentLoaded", async () => {
                getFields();
            })

            firstFeed.addEventListener("click", async (event) => {
                const correctClick = event.target.closest(".field");
                
                if (correctClick) {
                    currentLayer = 1;

                    resetViews();

                    const clickedElementName = correctClick.getAttribute('data-name');
                    parentName = clickedElementName;
                    parentIdentity = correctClick.getAttribute('data-id');
                    
                    feedArea.setAttribute('data-layer', currentLayer);
                    feedArea.setAttribute('data-type', 'technology');
                    feedArea.setAttribute('data-parentIdentity', parentIdentity);

                    showParentName.textContent = parentName;
                    
                    let getTechnologies = await fetch(`/get-technologies/${parentIdentity}`);
                    let children = await getTechnologies.json();

                    firstFeed.classList.add("hidden");
                    thirdFeed.classList.add("hidden");
                    readArea.classList.add('hidden');
                    secondFeed.classList.remove('hidden');

                    if (children.length <= 0) {
                        return secondFeed.textContent = `No Technologies Are Available Under ${clickedElementName} Field`
                    }

                    children.forEach(technology => {
                        const div = document.createElement('div');
                        div.classList.add('technology');

                        const p_ele = document.createElement('p');
                        p_ele.textContent = clickedElementName; 
                        const p_ele_2 = document.createElement('p');
                        p_ele_2.textContent = technology.displayName;

                        div.setAttribute('data-id', technology._id);
                        div.setAttribute('data-name', technology.displayName);
                        div.setAttribute('data-layer', technology.layer);
                        div.appendChild(p_ele);
                        div.appendChild(p_ele_2);
                        secondFeed.appendChild(div);
                    })
                }
            })

            secondFeed.addEventListener('click', async (event) => {
                const correctClick = event.target.closest('.technology');

                if (correctClick) {

                    resetViews();

                    currentLayer = 2;
                    parentName = correctClick.getAttribute('data-name');
                    parentIdentity = correctClick.getAttribute('data-id');

                    feedArea.setAttribute('data-layer', currentLayer);
                    feedArea.setAttribute('data-type', 'document'); // Defaulting to document since we trigger click next
                    feedArea.setAttribute('data-parentIdentity', parentIdentity);

                    showParentName.textContent = parentName;
                    
                    firstFeed.classList.add('hidden');
                    secondFeed.classList.add('hidden');
                    readArea.classList.add('hidden');
                    thirdFeed.classList.remove('hidden');

                    topicsTab.click();
                }
            })



            topicsTab.addEventListener('click', async () => {
                console.log('Topics tab clicked.');
                currentLayer = 2;

                resetViews();

                feedArea.setAttribute('data-layer', currentLayer);
                feedArea.setAttribute('data-type', 'topic'); // Changed from 'document' to 'topic'
                feedArea.setAttribute('data-parentIdentity', parentIdentity);

                // This fetches your topics from the backend
                const getTopics = await fetch(`/get-topics/${parentIdentity}`);
                const topics = await getTopics.json();
                console.log(topics);

                if (!topics || topics.length <= 0) {
                    contentArea.innerHTML = `<h4>No Topics Here!</h4>`;
                    return;
                }

                topics.forEach(topic => {
                    const div = document.createElement('div');
                    div.classList.add('topic'); // Changed class from 'document' to 'topic'
                    div.setAttribute('data-id', topic._id);
                    div.setAttribute('data-name', topic.displayName);
                    div.setAttribute('data-layer', topic.layer);

                    const p_ele = document.createElement('p');
                    p_ele.textContent = parentName;
                    const p_ele_2 = document.createElement("p");
                    p_ele_2.textContent = topic.displayName;
                    const p_ele_3 = document.createElement('p');
                    p_ele_3.textContent = "Topic";

                    div.appendChild(p_ele);
                    div.appendChild(p_ele_2);
                    div.appendChild(p_ele_3);
                    contentArea.appendChild(div); // Still goes into the third feed's content area
                });
            });


            fourthFeed.addEventListener('click', async (event) => {
                const documentClick = event.target.closest('.document');

                if (documentClick) {
                    currentLayer = 4;
                    console.log('Clicked on a document inside fourthFeed');

                    let docIdentity = documentClick.getAttribute('data-id');
                    let docName = documentClick.getAttribute('data-name');
                    showParentName.textContent = docName;

                    // Hide the fourthFeed and show the final reading view
                    fourthFeed.classList.add('hidden');
                    readArea.classList.remove('hidden');

                    // Fetch tabs for this specific document
                    const getDocContentTabs = await fetch(`/get-doc-content-tabs/${docIdentity}`);
                    openTabsArr = await getDocContentTabs.json();
                    console.log(`The available tabs: ${openTabsArr}`);

                    tabs.innerHTML = ''; // Clear old tabs before appending new ones

                    for (let i = 0; i < openTabsArr.length; i++) {
                        const div = document.createElement('div');
                        div.classList.add('tabSwitch');
                        div.textContent = openTabsArr[i].name;
                        div.setAttribute('data-id', openTabsArr[i]._id);
                        div.setAttribute('data-layer', openTabsArr[i].layer);
                        tabs.appendChild(div);
                    }

                    const firstTab = tabs.querySelectorAll('.tabSwitch');

                    if (firstTab.length <= 0) {
                        return;
                    } else {
                        // CRITICAL FIX: Update parentIdentity to the document's ID 
                        // so your separate tabs 'click' event listener knows which document parent to fetch content for!
                        parentIdentity = docIdentity; 
                        firstTab[0].click(); 
                    }
                }
            });

            frameworksTab.addEventListener('click', async () => {
                console.log('frameworks tab clicked');
                currentLayer = 2;

                resetViews();
                
                feedArea.setAttribute('data-layer', currentLayer);
                feedArea.setAttribute('data-type', 'framework');
                feedArea.setAttribute('data-parentIdentity', parentIdentity);

                const getFrameworks = await fetch(`/get-frameworks/${parentIdentity}`);
                const frameworks = await getFrameworks.json();
                console.log(frameworks);

                frameworks.forEach(fram => {
                    const div = document.createElement('div');
                    div.classList.add('framework');
                    div.setAttribute('data-id', fram._id);
                    div.setAttribute('data-name', fram.displayName);
                    div.setAttribute('data-layer', fram.layer);

                    const p_ele = document.createElement('p');
                    p_ele.textContent = parentName;
                    const p_ele_2 = document.createElement('p');
                    p_ele_2.textContent = fram.displayName;
                    const p_ele_3 = document.createElement('p');
                    p_ele_3.textContent = fram.species;
                    
                    div.appendChild(p_ele);
                    div.appendChild(p_ele_2);
                    div.appendChild(p_ele_3);
                    contentArea.appendChild(div);
                 })
             })




           
thirdFeed.addEventListener('click', async (event) => {
    const topicClick = event.target.closest('.topic'); // Captures the topic click
    const frameworkClick = event.target.closest('.framework');

    if (topicClick) {
        currentLayer = 2;
        console.log('Clicked on a topic');

        parentIdentity = topicClick.getAttribute('data-id');
        parentName = topicClick.getAttribute('data-name');
        showParentName.textContent = parentName;

        feedArea.setAttribute('data-layer', currentLayer);
        feedArea.setAttribute('data-parentName', parentName);
        feedArea.setAttribute('data-parentIdentity', parentIdentity);
        
        // Hide thirdFeed and display fourthFeed
        firstFeed.classList.add('hidden');
        secondFeed.classList.add("hidden");
        thirdFeed.classList.add('hidden');
        fourthFeed.classList.remove('hidden'); // Show your new fourth feed layer
        readArea.classList.add('hidden');

        // Fetching the real documents under this topic ID
        // Note: Make sure your server route matches this URL pattern!
        const getDocuments = await fetch(`/get-documents-by-topic/${parentIdentity}`);
        const documents = await getDocuments.json();
        
        fourthFeed.innerHTML = ''; // Keep it clean

        if (!documents || documents.length <= 0) {
            fourthFeed.innerHTML = `<h4>No documents available under the "${parentName}" topic.</h4>`;
            return;
        }

        // Render the actual documents inside the fourthFeed layer
        documents.forEach(docu => {
            const div = document.createElement('div');
            div.classList.add('document'); // This is your real document class now
            div.setAttribute('data-id', docu._id);
            div.setAttribute('data-name', docu.displayName);
            div.setAttribute('data-layer', docu.layer);

            const p_ele = document.createElement('p');
            p_ele.textContent = parentName; // Displays the parent Topic name
            const p_ele_2 = document.createElement('p');
            p_ele_2.textContent = docu.displayName; // Displays the Document name

            div.appendChild(p_ele_2);
            div.appendChild(p_ele);
            fourthFeed.appendChild(div);
        });
    }
});



            tabs.addEventListener('click', async (event) => {
                const correctClick = event.target.closest('.tabSwitch');
                if (correctClick) {
                    currentLayer = correctClick.getAttribute('data-layer'); //The reading phase, layer 3
                    let childId = correctClick.getAttribute('data-id');

                    const getTabContent = await fetch(`/get-tab-content/${parentIdentity}/${childId}`);
                    const content = await getTabContent.json();

                    let rawText = content.content;
                    console.log(rawText);
                    htmlConvertor(rawText);
                }
            })









            function htmlConvertor(rawMark) {
                if (!rawMark) {
                    documentView.innerHTML = "";
                    return;
                }

                // 1. MASK SPECIAL CHARS
                let processed = rawMark.replace(/&/g, "&&aammpp;")
                                    .replace(/</g, "&&lltt;")
                                    .replace(/>/g, "&&ggtt;");

                processed = processed.replace(/(?:keys|key)\s*=\s*\[[^\]]+\]/i, "");

                // 1.5 ISOLATE CODE BLOCKS (The Placeholder Fix)
                const codeBlocks = [];
                processed = processed.replace(/{code\s*(\w+)?}([\s\S]*?){\/code}/g, (match, lang, content) => {
                    const id = `___CODE_BLOCK_${codeBlocks.length}___`;
                    const language = (lang && lang.trim()) ? lang.trim().toLowerCase() : 'javascript';
                    
                    let safeContent = content
                        .replace(/&&aammpp;/g, "&amp;")
                        .replace(/&&lltt;/g, "&lt;")
                        .replace(/&&ggtt;/g, "&gt;");
                    
                    codeBlocks.push({ content: safeContent.trim(), language: language });
                    return id;
                });


                // 2. CONVERT TAGS TO HTML
                processed = processed.replaceAll('{b}', "<b>").replaceAll('{/b}', "</b>")
                    .replaceAll("{i}", "<i>").replaceAll("{/i}", "</i>")
                    .replaceAll('{u}', "<u>").replaceAll('{/u}', '</u>')
                    .replaceAll('{s}', "<s>").replaceAll('{/s}', '</s>')
                    .replaceAll('{strong}', "<strong>").replaceAll('{/strong}', "</strong>")
                    .replaceAll('{em}', "<em>").replaceAll('{/em}', "</em>")
                    .replaceAll('{mark}', "<mark>").replaceAll('{/mark}', "</mark>")
                    .replaceAll('{del}', "<del>").replaceAll('{/del}', "</del>")
                    .replaceAll('{ins}', "<ins>").replaceAll('{/ins}', "</ins>")
                    .replaceAll('{sub}', "<sub>").replaceAll('{/sub}', "</sub>")
                    .replaceAll('{sup}', "<sup>").replaceAll('{/sup}', "</sup>")
                    .replaceAll('{small}', "<small>").replaceAll('{/small}', "</small>")
                    .replaceAll('{kbd}', "<kbd>").replaceAll('{/kbd}', "</kbd>")
                    .replaceAll('{code}', "<code>").replaceAll('{/code}', "</code>")
                    .replaceAll('{h1}', "<h1>").replaceAll('{/h1}', "</h1>")
                    .replaceAll('{h2}', "<h2>").replaceAll('{/h2}', "</h2>")
                    .replaceAll('{h3}', "<h3>").replaceAll('{/h3}', "</h3>")
                    .replaceAll('{h4}', "<h4>").replaceAll('{/h4}', "</h4>")
                    .replaceAll('{h5}', "<h5>").replaceAll('{/h5}', "</h5>")
                    .replaceAll('{h6}', "<h6>").replaceAll('{/h6}', "</h6>")
                    .replaceAll('{ol}', "<ol>").replaceAll('{/ol}', "</ol>")
                    .replaceAll('{ul}', "<ul>").replaceAll('{/ul}', "</ul>")
                    .replaceAll('{li}', "<li>").replaceAll('{/li}', "</li>")
                    .replaceAll('{blockquote}', "<blockquote>").replaceAll('{/blockquote}', "</blockquote>")
                    .replaceAll('{line}', "<hr>").replaceAll('{hr}', "<hr>")
                    .replaceAll('{note}', '<div class="note">').replaceAll('{/note}', "</div>")
                    .replaceAll('{funfact}', '<div class="funfact">').replaceAll('{/funfact}', "</div>")
                    .replaceAll('{warning}', '<div class="warning">').replaceAll('{/warning}', "</div>")
                    .replaceAll('{table}', '<table>').replaceAll('{/table}', "</table>")
                    .replaceAll('{thead}', "<thead>").replaceAll('{/thead}', "</thead>")
                    .replaceAll('{tbody}', "<tbody>").replaceAll('{/tbody}', "</tbody>")
                    .replaceAll('{tfoot}', "<tfoot>").replaceAll('{/tfoot}', "</tfoot>")
                    .replaceAll('{tr}', "<tr>").replaceAll('{/tr}', "</tr>")
                    .replaceAll('{th}', '<th>').replaceAll('{/th}', "</th>")
                    .replaceAll('{td}', '<td>').replaceAll('{/td}', "</td>")
                    .replaceAll('{caption}', "<caption>").replaceAll('{/caption}', "</caption>")
                    .replaceAll('{cw}', `<span class="code-word">`).replaceAll("{/cw}", "</span>");

                // 3. PARAMETER TAGS
                processed = processed.replace(/{color\s+([^}]+)}/g, '<span style="color: $1;">')
                                    .replace(/{size\s+([0-9]+)}/g, '<span style="font-size: $1px;">')
                                    .replace(/{highlight\s+([^}]+)}/g, '<span style="background-color: $1; padding: 2px 6px; border-radius: 4px;">')
                                    .replace(/{link\s+([^}]+)}/g, '<a href="$1" target="_blank" rel="noopener">')
                                    .replaceAll('{/color}', '</span>').replaceAll('{/size}', '</span>').replaceAll('{/highlight}', '</span>');

                // 4. UNMASK
                processed = processed.replace(/&&aammpp;/g, "&amp;").replace(/&&lltt;/g, "&lt;").replace(/&&ggtt;/g, "&gt;");

                // ==========================================
                // 4. BLOCK FORMATTING - FIXED SPACING
                // ==========================================
                const blocks = processed.split(/\n\s*\n+/);
                let htmlOutput = '';

                for (let block of blocks) {
                    if (!block.trim()) continue;
                    block = block.trim();

                    // Code Block Restoration
                    if (block.includes('___CODE_BLOCK_')) {
                        block = block.replace(/___CODE_BLOCK_(\d+)___/g, (match, index) => {
                            const cb = codeBlocks[index];
                            return `<pre><code class="language-${cb.language}">${cb.content}</code></pre>`;
                        });
                        htmlOutput += block + '<br><br>';
                    }
                    // Structural blocks (headings, lists, tables, custom blocks, etc.)
                    else if (/^<(h1|h2|h3|h4|h5|h6|ol|ul|table|div|hr|blockquote)/i.test(block) || 
                            block.includes('<div class="note') ||
                            block.includes('<div class="funfact') ||
                            block.includes('<div class="warning')) {
                        htmlOutput += block + '<br><br>';
                    } 
                    // Normal paragraphs - single \n becomes <br>
                    else {
                        const withBreaks = block.replace(/\n/g, '<br>');
                        htmlOutput += `<p>${withBreaks}</p>`;
                    }
                }
                // 6. ASSEMBLE
                const styleSheet = `
                    <style>
                        .preview {
                            font-family: 'Segoe UI', system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
                            line-height: 1.8;
                            color: #1f2937;
                            max-width: 960px;
                            margin: 0 auto;
                            padding: 50px 40px;
                            background: #ffffff;
                        }

                        /* ==================== HEADINGS ==================== */
                        .preview h1 {
                            font-size: 2.8rem;
                            font-weight: 750;
                            color: #0f172a;
                            margin: 2.2em 0 0.8em 0;
                            padding-bottom: 0.6rem;
                            border-bottom: 4px solid #334155;
                            letter-spacing: -0.04em;
                            line-height: 1.1;
                        }

                        .preview h2 {
                            font-size: 2.1rem;
                            font-weight: 700;
                            color: #1e2937;
                            margin: 2em 0 0.7em 0;
                            position: relative;
                        }

                        .preview h2::before {
                            content: '';
                            position: absolute;
                            left: -24px;
                            top: 0.4em;
                            width: 8px;
                            height: 8px;
                            background: #64748b;
                            border-radius: 50%;
                        }

                        .preview h3 {
                            font-size: 1.75rem;
                            font-weight: 680;
                            color: #334155;
                            margin: 1.8em 0 0.6em 0;
                        }

                        .preview h4 {
                            font-size: 1.45rem;
                            font-weight: 650;
                            color: #475569;
                            margin: 1.6em 0 0.5em 0;
                        }

                        .preview h5, .preview h6 {
                            font-size: 1.25rem;
                            font-weight: 600;
                            color: #64748b;
                            margin: 1.4em 0 0.5em 0;
                        }

                        /* ==================== TEXT & PARAGRAPHS ==================== */
                        .preview p {
                            margin: 1.25em 0;
                            font-size: 1.1rem;
                            color: #334155;
                        }

                        .preview strong, .preview b {
                            color: #1e2937;
                            font-weight: 700;
                        }

                        .preview em, .preview i {
                            color: #475569;
                        }

                        /* ==================== BLOCKS & QUOTES ==================== */
                        .preview blockquote {
                            border-left: 5px solid #64748b;
                            padding-left: 1.8rem;
                            margin: 2.2em 0;
                            color: #475569;
                            font-style: italic;
                            background: #f8fafc;
                            padding: 1.4rem 2rem;
                            border-radius: 8px;
                        }

                        /* ==================== CODE BLOCKS (Enhanced) ==================== */
                        .preview pre {
                            background: #0f172a;
                            color: #e2e8f0;
                            padding: 1.8rem 2rem;
                            border-radius: 14px;
                            overflow-x: auto;
                            margin: 2.4em 0;
                            box-shadow: 0 10px 20px -5px rgb(15 23 42 / 0.3);
                            border: 1px solid #1e2937;
                            font-size: 0.97rem;
                            line-height: 1.7;
                        }

                        .preview code {
                            font-family: 'Fira Code', 'JetBrains Mono', ui-monospace, monospace;
                            font-size: 0.95rem;
                            line-height: 1.65;
                        }

                        .preview .code-keyword { color: #c084fc; font-weight: 600; }
                        .preview .code-function { color: #60a5fa; }
                        .preview .code-variable { color: #f472b6; }
                        .preview .code-string { color: #4ade80; }
                        .preview .code-operator { color: #67e8f9; }

                        /* ==================== CUSTOM BLOCKS ==================== */
                        .preview .note, 
                        .preview .funfact, 
                        .preview .warning {
                            padding: 1.8rem 2rem;
                            margin: 2.4em 0;
                            border-radius: 14px;
                            border-left: 7px solid;
                            box-shadow: 0 8px 15px -3px rgb(0 0 0 / 0.1);
                        }

                        .preview .note {
                            background: #fffbeb;
                            border-color: #f59e0b;
                            color: #78350f;
                        }

                        .preview .funfact {
                            background: #ecfdf5;
                            border-color: #10b981;
                            color: #064e3b;
                        }

                        .preview .warning {
                            background: #fef2f2;
                            border-color: #ef4444;
                            color: #7f1d1d;
                        }

                        .preview .code-word {
                            background: #000;
                            color: lime;
                            border-right: 1.3px solid #6d6d6d;
                            border-bottom: 1.3px solid #6d6d6d;
                            border-radius: 5px;
                            padding-left: 5px;
                            padding-right: 5px;
                            font-family: 'Fira Code', 'JetBrains Mono', ui-monospace, monospace;
                        }

                        /* ==================== TABLES ==================== */
                        .preview table {
                            width: 100%;
                            border-collapse: collapse;
                            margin: 2.8em 0;
                            background: white;
                            border-radius: 12px;
                            overflow: hidden;
                            box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1);
                        }

                        .preview th {
                            background: #1e2937;
                            color: white;
                            padding: 18px 22px;
                            text-align: left;
                            font-weight: 600;
                            font-size: 1.02rem;
                        }

                        .preview td {
                            padding: 18px 22px;
                            border-bottom: 1px solid #e2e8f0;
                        }

                        .preview tr:last-child td {
                            border-bottom: none;
                        }

                        .preview tr:nth-child(even) {
                            background: #f8fafc;
                        }

                        /* ==================== LISTS ==================== */
                        .preview ul, 
                        .preview ol {
                            margin: 1.2em 0;
                            padding-left: 2.2rem;
                        }

                        .preview li {
                            margin-bottom: 0.45em;        /* Much tighter */
                            line-height: 1.7;
                        }

                        .preview li:last-child {
                            margin-bottom: 0;
                        }

                        .preview ul { 
                            list-style-type: disc; 
                        }

                        .preview ol { 
                            list-style-type: decimal; 
                        }
                        /* ==================== MISC ==================== */
                        .preview hr {
                            border: none;
                            height: 3px;
                            background: linear-gradient(to right, #e2e8f0, #94a3b8, #e2e8f0);
                            margin: 3.5em 0;
                            border-radius: 9999px;
                        }

                        .preview span[style*="background-color"] {
                            padding: 2px 7px;
                            border-radius: 5px;
                        }

                        /* Small responsiveness */
                        @media (max-width: 768px) {
                            .preview {
                                padding: 30px 20px;
                            }
                            .preview h1 { font-size: 2.4rem; }
                        }
                    </style>`;
                // (I kept the styleSheet variable accessible here for you to inject your full CSS block)
                
                documentView.innerHTML = styleSheet + htmlOutput;

                // 7. PRISM HIGHLIGHTING
                setTimeout(() => {
                    documentView.querySelectorAll('pre code').forEach(block => Prism.highlightElement(block));
                }, 10);
            }