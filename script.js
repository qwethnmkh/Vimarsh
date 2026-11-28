const cookieParser = require('cookie-parser');
const { getMaxListeners } = require('events');
const express = require('express');
const port = process.env.PORT || 3000;
const app = express();
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const path = require("path");
const lancedb = require("@lancedb/lancedb");

const LANCE_DB_DIR = path.join(__dirname, "lance_db");

let lanceDb = null;
let documentsTable = null;
let sectionsTable = null;

async function initLanceDb() {
    lanceDb = await lancedb.connect(LANCE_DB_DIR);

    const existingTables = await lanceDb.tableNames();

    if (existingTables.includes("Documents")) {
        documentsTable = await lanceDb.openTable("Documents");
    }

    if (existingTables.includes("Sections")) {
        sectionsTable = await lanceDb.openTable("Sections");
    }
}

let localEmbedder = null; // Global holder for the vector embedding AI engine
let envRef = null;

async function initializeLocalModel() {
    try {
        // Load ESM @xenova/transformers inside CommonJS without syntax clash
        const transformers = await import('@xenova/transformers');
        const { pipeline, env } = transformers;
        envRef = env;

        env.localModelPath = path.join(__dirname, 'local_models');
        env.allowLocalModels = true;
        // env.allowRemoteModels = false; // uncomment once model files are in place

        const modelName = 'Xenova/multilingual-e5-base';
        console.log(`⏳ Checking local hard disk for '${modelName}' model...`);

        localEmbedder = await pipeline('feature-extraction', modelName);

        console.log(`✅ Local AI Model successfully loaded! ${modelName} ready.`);
    } catch (error) {
        console.error("❌ Failed to initialize local AI model:", error);
    }
}

const primaryStyle = fs.readFileSync(path.join(__dirname, 'public', 'css', 'primaryCss.txt'), 'utf8');

app.use(cookieParser());

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname, 'views')));
app.use(express.json());

// --- ADDED THIS FUNCTION ABOVE MONGOOSE CONNECT ---
async function initializeLocalModel() {
    try {
        console.log("⏳ Checking local hard disk for 'Xenova/bge-base-en-v1.5' model...");
        
        // Loads from ./local_models/ directory
        localEmbedder = await pipeline('feature-extraction', 'Xenova/bge-base-en-v1.5');
        
        console.log("✅ Local AI Model successfully loaded! 768 dimensions ready.");
    } catch (error) {
        console.error("❌ Failed to initialize local AI model:", error);
    }
}


// --- UPDATEED THE MONGOOSE CONNECTION BLOCK ---
mongoose.connect('mongodb://localhost:27017/Documentations').then(async () => {
    console.log(`Successfully connected to the database.`);
    
    // Initialize the local vector engine right after DB connects
    await initializeLocalModel();
    
}).catch((err) => {
    console.log(`Connection failed: ${err}`);
});

const fieldSchema = new mongoose.Schema({
    type: String, //Field || field
    name: String,
    description: String,
    coverImageUrl: {type: String, default: "https://i.postimg.cc/JnsfkMJk/cubic-Formula.png"}
})

const SubjectSchema = new mongoose.Schema({
    type: String, //Subject || subject
    parent_id: String,
    name: String,
    description: String,
    coverImageUrl: {type: String, default: "https://i.postimg.cc/JnsfkMJk/cubic-Formula.png"}
})

const topicSchema = new mongoose.Schema({
    type: String, //Topic || topic
    parent_id: String,
    name: String,
    description: String,
    coverImageUrl: {type: String, default: "https://i.postimg.cc/JnsfkMJk/cubic-Formula.png"}
})

const tabSchema = new mongoose.Schema({
    identity: String,
    type: String, //Tab || tab
    parent_document_id: {type: String, required: true},
    name: String,
    content: [String], //The IDs of the sections, (Arweave TXIDS loaded from the Parmaweb)
    language: String,
})

const documentSchema = new mongoose.Schema({
    type: String, //Document || document
    author_id: {type: String, required: true},
    subAuthors: {type: [String], required: false},
    name: String,
    description: String,
    tabs: [tabSchema], //The tabs of the document
    coverImageUrl: {type: String, default: "https://i.postimg.cc/JnsfkMJk/cubic-Formula.png"},
    likes: {type: String, default: "0"},
    dislikes: {type: String, default: "0"},
    views: {type: String, default: "0"},
    date: String,
    language: String
})


//The 'section' will be at the permaweb Arweave in future, for now, we are testing it in the mongo db
const sectionSchema = new mongoose.Schema({
    type: String, //Section || section
    parent_document_id: {type: String, required: true},
    parent_tab_id: {type: String, required: true},
    name: String,
    content: String, //The content written inside this section
    language: String,
})

const userSchema = new mongoose.Schema({
    name: String,
    password: String,
    email: String,
    username: String,
    role: {type: String, default: "user"},
    loginToken: String,
    loginTime: String,
})

const fieldModel = mongoose.model('Field', fieldSchema, 'Field_Organization');
const subjectModel = mongoose.model('Technology', SubjectSchema, 'Field_Organization');
const topicModel = mongoose.model('Topic', topicSchema, 'Field_Organization');
const documentModel = mongoose.model('Document', documentSchema, "Documents_Head");
const sectionModel = mongoose.model('Section', sectionSchema, "Parmaweb");
const userModel = mongoose.model('User', userSchema, "users");

app.post('/login', async (req, res) => {
    const email = req.body.email;
    const password = req.body.password;
    const universalmailRegex = /^[a-zA-Z0-9.+-_]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/;

    const correctEmail = universalmailRegex.test(email);
    const correctPassword = /^\S{8,64}$/.test(password);

    if (!correctEmail) {
        res.status(404).json({
            emailStatus: false,
            emailMsg: 'Wrong Email Format!'
        })
        return;
    }

    if (!correctPassword) {
        res.status(404).json({
            passwordStatus: false,
            passwordMsg: 'Passwords should be between 8 to 64 characters!',
        })
        return;
    }

    const accountExists = await userModel.findOne({email: email}).select('password role username');
    if (!accountExists) {
        return res.status(404).json({emailStatus: false, emailMsg: "This accpunt doesn't exist, please consider registering"});
    }

    if (accountExists.password !== password) {
        return res.status(404).json({passwordStatus: false, passwordMsg: "Incorrect password!"});
    }

    const uniqueLoginToken = await uniqueTokenGenerator();
    accountExists.loginToken = uniqueLoginToken;
    accountExists.loginTime = new Date().getTime();
    await accountExists.save();

    res.cookie('userData', {loginToken: uniqueLoginToken, role: accountExists.role, username: accountExists.username}, {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 48 * 60 * 60 * 1000,
    })

    return res.status(200).json({
        emailStatus: true,
        passwordStatus: true,
        success: true,
        message: "Login Successful",
        role: accountExists.role,
    });
})

app.post("/sign-up", async (req, res) => {
    const name = req.body.name;
    const email = req.body.email;
    const password = req.body.password;

    const universalmailRegex = /^[a-zA-Z0-9.+-_]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/;
    const passwordRegex = /^\S{8,64}$/;
    const nameRegex = /^[^<>]+$/;

    const correctEmailForm = universalmailRegex.test(email);
    const correctPasswordForm = passwordRegex.test(password);
    const correctNameForm = nameRegex.test(name);
    
    if (!correctNameForm) {
        return res.status(404).json({nameStatus: false, nameMsg: "Name shouldn't include tag identifiers and math operators!"});
    }

    if (!correctEmailForm) {
        return res.status(404).json({emailStatus: false, emailMsg: `Incorrect mailing address typo!`});
    }
    
    if (!correctPasswordForm) {
        return res.status(404).json({passwordStatus: false, passwordMsg: `Please fill from 8 to 64 characters and do not include the white space.`});
    }
    
    const emailAlreadyExists = await userModel.findOne({email: email});

    if (emailAlreadyExists) {
        return res.status(404).json({emailStatus: false, emailMsg: `The email address ${email} is already registered! Try logging in?`});
    }

    const loginToken = await uniqueTokenGenerator();

    const User = new userModel({
        name: name,
        email: email,
        password: password,
        username: '',
        role: 'user',
        loginTime: new Date().getTime(),
        loginToken: loginToken
    });

    const saveUser = await User.save(); //Save the user object to the database. 

    res.cookie('userData', {loginToken: saveUser.loginToken, role: saveUser.role, username: saveUser.username}, {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 48 * 60 * 60 * 1000,
    })

    res.status(200).json({
        emailStatus: true,
        passwordStatus: true,
        nameStatus: true,
        name: saveUser.name,
        email: saveUser.email,
        username: saveUser.username,
    })
})

//The guard, that checks the user's unique authentication token(login token) before reaching to the other routes listed below
app.use(async (req, res, next) => {
    try {
        if (!req.cookies || !req.cookies.userData) {
            return res.status(401).sendFile(path.join(__dirname, 'views', 'authentication.html'));
        }
    
        let loginToken = req.cookies.userData.loginToken;
        const validateUser = await userModel.findOne({loginToken: loginToken});
    
        if (!validateUser) {
            return res.status(401).sendFile(path.join(__dirname, 'views', 'authentication.html'));
        }

        validateUser.loginTime = new Date().getTime();
        await validateUser.save();

        res.cookie('userData', {
            loginToken: validateUser.loginToken,
            role: validateUser.role,
            username: validateUser.username,
        }, {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            maxAge: 48 * 60 * 60 * 1000,
        })
    
        let uerRole = req.cookies.userData.role;
        req.user = validateUser;
        next();
    } catch (error) {
        res.status(500).json({error: 'Internal Server Error; Code: 500'})
    }
})

app.get("/", async (req, res) => {
    const username = req.cookies.userData.username;
    const role = req.cookies.userData.role;
    const loginToken = req.cookies.userData.loginToken;

    if (role === 'user') {
        res.sendFile(path.join(__dirname, 'views', 'userFeed.html'));
    } else if (role === 'admin') {
        const checkInDb = await userModel.findOne({loginToken: loginToken}).select('role');
        if (checkInDb.role !== 'admin') {
            return res.status(401).json({error: 'You are not an admin, scam request rejected!'});
        }

        res.sendFile(path.join(__dirname, 'views', 'adminfeed.html'));
    }

})


async function vectorizeText(text, mode = 'passage') {
    if (!text || typeof text !== 'string' || !text.trim()) {
        throw new Error("Text field is required and must be a non-empty string.");
    }

    if (!localEmbedder) {
        throw new Error("AI Model is still loading from hard disk.");
    }

    const prefix = mode === 'query' ? 'query: ' : 'passage: ';
    const output = await localEmbedder(`${prefix}${text}`, {
        pooling: 'mean',
        normalize: true
    });

    return Array.from(output.data);
}


async function uniqueTokenGenerator() {
    const alphabetCaps = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'];
    const alphabetSmalls = alphabetCaps.map(char => char.toLowerCase());
    const numbers = [1,2,3,4,5,6,7,8,9,0];
    const specialLetters = ['~','!','@','#','$','%','^','&','*','-','_','+'];
    let uniqueToken = 'Vimarsh_';
    
    for (let i = 0; i < 7; i++) {
        let randomCap = alphabetCaps[Math.floor(Math.random() * alphabetCaps.length)];
        let randomSmall = alphabetSmalls[Math.floor(Math.random() * alphabetSmalls.length)];
        let randomNumber = numbers[Math.floor(Math.random() * numbers.length)];
        let randomSpecialLetter = specialLetters[Math.floor(Math.random() * specialLetters.length)];

        uniqueToken = uniqueToken + randomCap + randomNumber + randomSmall + randomSpecialLetter + alphabetCaps[randomNumber];
    }

    uniqueToken += "_Radhae_Krishna_";

    const isTokenAlreadyExists = await userModel.findOne({loginToken: uniqueToken});
    if (isTokenAlreadyExists) {
        return uniqueTokenGenerator();
    }
    
    return uniqueToken;
}

//Sending prompts to outer models, helper functions
const GROQ_API_KEY = process.env.GROQ_API_KEY || "";
let cachedGroqModels = null;
let currentModelIndex = 0;

async function getGroqModelPool() {
    if (cachedGroqModels && cachedGroqModels.length > 0) return cachedGroqModels;
    if (!GROQ_API_KEY) return;

    const res = await fetch("https://api.groq.com/openai/v1/models", {
        headers: { "Authorization": `Bearer ${GROQ_API_KEY}` }
    });

    if (!res.ok) {
        const err = await res.text();
        throw new Error(`Failed to list Groq models (${res.status}): ${err}`);
    }

    const data = await res.json();
    const available = (data.data || [])
        .map(m => m.id)
        // Exclude audio, speech (orpheus), moderation/guard, and safeguard models
        .filter(id => !/whisper|tts|orpheus|guard|playai|distil-whisper/i.test(id));

    console.log("[Groq] Available text models on your key:", available);

    const preferredOrder = [
        "openai/gpt-oss-20b",
        "openai/gpt-oss-120b",
        "qwen/qwen3.8-27b",
        "allam-2-7b"
    ];

    const ordered = [
        ...preferredOrder.filter(id => available.includes(id)),
        ...available.filter(id => !preferredOrder.includes(id))
    ];

    if (ordered.length === 0) {
        throw new Error("No active text models found on this Groq API key.");
    }

    cachedGroqModels = ordered;
    console.log(`[Groq] Model pool order:`, cachedGroqModels);
    return cachedGroqModels;
}

async function sendPromptToModel(promptText) {
    const maxRetries = 10;
    const modelPool = await getGroqModelPool();

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        const activeModel = modelPool[currentModelIndex % modelPool.length];

        await new Promise(resolve => setTimeout(resolve, 3500));

        console.log(`[Groq] Sending prompt to ${activeModel} (attempt ${attempt})...`);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 120000);

        try {
            const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${GROQ_API_KEY}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model: activeModel,
                    messages: [
                        { role: "user", content: promptText }
                    ],
                    temperature: 0.2
                }),
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            // If a model isn't a valid chat model or needs terms accepted (400/404), remove it from the pool and rotate
            if ((response.status === 400 || response.status === 404) && modelPool.length > 1) {
                const errBody = await response.text();
                console.warn(`[Groq] Removing unusable model ${activeModel} (${response.status}): ${errBody}`);
                modelPool.splice(currentModelIndex % modelPool.length, 1);
                currentModelIndex = currentModelIndex % modelPool.length;
                continue;
            }

            if (response.status === 429 && attempt < maxRetries) {
                const retryHeader = response.headers.get("retry-after");
                const errBody = await response.text();
                const bodyMatch = errBody.match(/try again in ([\d.]+)s/i);

                // Rotate across the pool first; if we've cycled through every model once, pause 62s so buckets refill
                if (modelPool.length > 1 && attempt % modelPool.length !== 0) {
                    currentModelIndex = (currentModelIndex + 1) % modelPool.length;
                    const nextModel = modelPool[currentModelIndex];
                    console.log(`[Groq] ${activeModel} rate limited (429). Switching immediately to ${nextModel}...`);
                    await new Promise(resolve => setTimeout(resolve, 2000));
                    continue;
                }

                const parsedSec = retryHeader
                    ? Math.ceil(parseFloat(retryHeader)) + 2
                    : bodyMatch
                    ? Math.ceil(parseFloat(bodyMatch[1])) + 2
                    : 62;
                const waitSec = Math.max(parsedSec, 62);
                currentModelIndex = (currentModelIndex + 1) % modelPool.length;
                console.log(`[Groq] All models busy (429). Cooling down ${waitSec}s before resuming on ${modelPool[currentModelIndex]}...`);
                await new Promise(resolve => setTimeout(resolve, waitSec * 1000));
                continue;
            }

            if (!response.ok) {
                const errBody = await response.text();
                throw new Error(`Groq HTTP ${response.status}: ${errBody}`);
            }

            const data = await response.json();
            return data.choices[0].message.content;

        } catch (error) {
            clearTimeout(timeoutId);
            if (attempt === maxRetries) {
                console.error(`[Groq Error]:`, error.message);
                throw error;
            }
            await new Promise(resolve => setTimeout(resolve, 5000));
        }
    }
}

function parseJsonStringArray(rawText) {
    if (typeof rawText !== 'string') return null;

    // Strip optional ```json ... ``` wrappers if a model still adds them
    const cleaned = rawText
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

    try {
        const parsed = JSON.parse(cleaned);
        if (!Array.isArray(parsed)) return null;

        const stringsOnly = parsed
            .filter(item => typeof item === 'string' && item.trim().length > 0)
            .map(item => item.trim());

        return stringsOnly.length > 0 ? stringsOnly : null;
    } catch {
        return null;
    }
}

async function fetchMatchesFromTable(table, vectorsArray, perTopicLimit = 10) {
    const allHits = [];

    // 1. Search the given table (documents or sections) for each vector
    for (let v = 0; v < vectorsArray.length; v++) {
        const currentVector = vectorsArray[v];

        const hits = await table
            .vectorSearch(currentVector)
            .limit(perTopicLimit)
            .toArray();

        for (let h = 0; h < hits.length; h++) {
            const row = hits[h];
            const dist = (row._distance !== undefined && row._distance !== null)
                ? row._distance
                : 1;

            allHits.push({
                holdingId: row.holdingId,
                distance: dist
            });
        }
    }

    // 2. Keep only the first occurrence of each holdingId (earlier index wins)
    const duplicateFreeArr = [];

    for (let i = 0; i < allHits.length; i++) {
        const currentId = allHits[i].holdingId;
        if (!currentId) continue;

        let seenBefore = false;

        for (let j = 0; j < i; j++) {
            if (allHits[j].holdingId === currentId) {
                seenBefore = true;
                break;
            }
        }

        if (!seenBefore) {
            duplicateFreeArr.push(allHits[i]);
        }
    }

    return duplicateFreeArr;
}

app.get('/get-primary-css', (req, res) => {
    res.json({styleSheet: primaryStyle});
})

app.get('/decorateTheFeedWithDocuments', async (req, res) => {
    try {
        const uniqueLoginToken = req.cookies?.userData?.loginToken;
        if (!uniqueLoginToken) {
            return res.status(401).json({ err: "Unauthorized" });
        }

        if (!documentsTable) {
            return res.status(503).json({ err: "Search index not ready yet, please retry!" });
        }

        const prompt = `
Return ONLY a valid JSON array of 5 distinct, engaging educational or exploratory topic strings.
Rules:
- Output raw JSON only.
- Do NOT wrap the output in \`\`\` or \`\`\`json code fences.
- Do NOT include explanations, numbering, or extra text before or after the array.
- Each item must be a short string (2 to 6 words).

Example:
["Exploring the Ocean", "Calculus Foundations", "History of India", "Meditation for Beginners", "Exploring Mars"]
        `.trim();

        const rawReply = await sendPromptToModel(prompt);
        const topics = parseJsonStringArray(rawReply);

        if (!topics) {
            return res.status(500).json({ err: "Can't load feed, please refresh and retry!" });
        }

        const vectorsArray = [];
        for (let i = 0; i < topics.length; i++) {
            const vec = await vectorizeText(topics[i], 'query');
            vectorsArray.push(vec);
        }

        // 1. Await the async LanceDB search
        const matchingDocuments = await fetchMatchesFromTable(documentsTable, vectorsArray, 10);

        // 2. Fetch each matching document cleanly using [i].holdingId and findOne
        const actualDocumentsList = [];
        for (let i = 0; i < matchingDocuments.length; i++) {
            const matchingDocumentId = matchingDocuments[i].holdingId;
            if (!matchingDocumentId) continue;

            const actualDocument = await documentModel.findOne({ id: matchingDocumentId });
            if (actualDocument) {
                actualDocumentsList.push(actualDocument);
            }
        }

        return res.send({
            documents: actualDocumentsList
        });
    } catch (error) {
        console.error("Feed decoration error:", error);
        return res.status(500).json({ err: "Can't load feed, please refresh and retry!" });
    }
});

app.get('/checkEligibility', async (req, res) => {
    const uniqueLoginToken = req.cookies.userData.loginToken;
    const doesUserExists = await userModel.findOne({loginToken: uniqueLoginToken}).select('role');
    if (!doesUserExists) {
        return res.status(404).json('Account not exists');
    }

    res.sendFile(path.join(__dirname, 'views', 'writeDoc.html'));
})

app.listen(port, () => {
    console.log(`Server is now live at the port: ${port}`);
})