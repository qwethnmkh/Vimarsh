const cookieParser = require('cookie-parser');
const { getMaxListeners } = require('events');
const express = require('express');
const port = process.env.PORT || 3000;
const app = express();
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

// --- ADD THIS UNDER YOUR OTHER REQUIRES ---
const { pipeline, env } = require('@huggingface/transformers');

// Configure the model to save directly into a physical folder in your project
env.useFSCache = true;
env.cacheDir = path.join(__dirname, 'local_models');

let localEmbedder = null; // Global holder for the AI engine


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
    layer: Number,
    type: String,
    displayName: String,
})

const technologySchema = new mongoose.Schema({
    layer: Number,
    type: String,
    parent_id: String,
    name: String,
    displayName: String
})

const topicSchema = new mongoose.Schema({
    layer: Number,
    type: String,
    parent_id: String,
    displayName: String,
    name: String,
})

const documentSchema = new mongoose.Schema({
    layer: Number,
    type: String,
    parent_id: String,
    displayName: String,
    name: String,
    keys: [{type: String}]
})

const frameworkSchema = new mongoose.Schema({
    layer: Number,
    type: String,
    species: String,
    parent_id: String,
    name: String,
    displayName: String
})

const tabSchema = new mongoose.Schema({
    layer: Number,
    type: String,
    parent_id: String,
    name: String,
    content: String,
})

const userSchema = new mongoose.Schema({
    name: String,
    password: String,
    email: String,
    username: String,
    role: String,
    loginToken: String,
    loginTime: String,
})

const fieldModel = mongoose.model('Field', fieldSchema, 'All_Technologies');
const technologyModel = mongoose.model('Technology', technologySchema, 'All_Technologies');
const topicModel = mongoose.model('Topic', topicSchema, 'All_Technologies');
const documentModel = mongoose.model('Document', documentSchema, "All_Technologies");
const frameworkModel = mongoose.model("Framework", frameworkSchema, "All_Technologies");
const tabModel = mongoose.model('Tab', tabSchema, "Parmaweb");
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

//The link to the vector embeddor ai.
app.post('/api/vectorize', async (req, res) => {
    try {
        const { text } = req.body;

        if (!text) {
            return res.status(400).json({ success: false, message: "Text field is required." });
        }

        if (!localEmbedder) {
            return res.status(503).json({ success: false, message: "AI Model is still loading from hard disk..." });
        }

        // Generate the 768-dimension vector array locally
        const output = await localEmbedder(text, { pooling: 'mean', normalize: true });
        const vectorArray = Array.from(output.data);

        return res.status(200).json({
            success: true,
            dimensions: vectorArray.length,
            vector: vectorArray // The raw 768 floating point numbers array
        });

    } catch (error) {
        console.error("Vector generation error:", error);
        return res.status(500).json({ success: false, message: "Error generating vector." });
    }
});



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

app.get('/get-primary-css', (req, res) => {
    res.json({styleSheet: primaryStyle});
})

app.get("/get-fields", async (req, res) => {
    try {
        const fields = await fieldModel.find({layer: 0, type: 'field'}).select('displayName type layer');
        console.log(fields);
        res.json(fields);
    } catch(err) {
        console.error('Database Error: ', err);
        res.status(500).json({error: 'Failed to find the fields'});
    }
})

app.post('/create-field', (req, res) => {

})

app.get("/get-technologies/:id", async (req, res) => {
    const parent_id = req.params.id;
    try {
        const technologies = await technologyModel.find({layer: 1, type: 'technology', parent_id: parent_id}).select("displayName name type layer");
        console.log(technologies);
        res.json(technologies);
    } catch (error) {
        console.error("Database error: Cannot find the technologies under that field", error);
        res.status(500).json({error: '500 Internal error by database.'});
    }
})

app.get('/get-documents-by-topic/:id', async (req, res) => {
    const parent_id = req.params.id;
    console.log('Request came for the document, getting documents by topic.');
    try {
        const documents = await documentModel.find({layer: 2, type: 'document', parent_id: parent_id}).select('_id displayName type layer parent_id');
        console.log('Document successfullly found.', documents);
        res.json(documents);
    } catch (error) {
        console.error('Database Error: ', error);
        res.status(500).json({error: '500 Internal Server Error; Cannot reach to database'});
    }
})

app.get('/get-topics/:id', async (req, res) => {
    const parent_id = req.params.id;
    console.log(`Getting topic for ${parent_id}`);
    try {
        const topics = await topicModel.find({type: "topic", parent_id: parent_id, layer: 2}).select('_id displayName type layer parent_id');
        res.json(topics);
    } catch (error) {
        console.error(`Database error: ${error}`);
        res.status(500).json({error: '500 Inter Server Error!'});
    }
})

app.get('/get-frameworks/:id', async (req, res) => {
    const parent_id = req.params.id;
    try {
        const frameworks = await frameworkModel.find({layer: 2, type: 'framework', parent_id: parent_id}).select('displayName type species layer');
        res.json(frameworks);
    } catch (error) {
        console.error('Database Error: ', error);
        res.status(500).json({error: '500 Internal Server Error; Cannot reach to database'});
    }
})

app.get("/get-doc-content-tabs/:id", async (req, res) => {
    const id = req.params.id;
    try {
        const documentContent = await tabModel.find({parent_id: id, layer: 3, type: 'tab'}).select("layer type name");

        if (!documentContent) {
            return res.status(404).json({ error: "Document not found." });
        }
        
        console.log("Document tabs", documentContent);
        res.json(documentContent);
    } catch (error) {
        console.error(`Database error: ${error}`);
        res.status(500).json({error: `Internal error: code 500`});
    }
})

app.get('/get-tab-content/:id/:chid', async (req, res) => {
    const id = req.params.id;
    const childId = req.params.chid;
    try {
        const tabContent = await tabModel.findOne({parent_id: id, layer: 3, type: 'tab', _id: childId}).select('content');
        res.json({content: tabContent.content, id: tabContent._id});
    } catch (error) {
        console.error(`Database Error: ${error}`);
        res.status(500).json({error: `500 Internal Server Error!`});
    }
})

app.get('/checkEligibility', async (req, res) => {
    const uniqueLoginToken = req.cookies.userData.loginToken;
    const isUserAdmin = await userModel.findOne({loginToken: uniqueLoginToken}).select('role');
    if (!isUserAdmin) {
        return res.status(404).json('Account not exists');
    }
    if (isUserAdmin && isUserAdmin.role !== 'admin') {
        return res.status(401).json('Unauthorized for this action');
    }

    res.sendFile(path.join(__dirname, 'views', 'writeDoc.html'));
})

app.listen(port, () => {
    console.log(`Server is now live at the port: ${port}`);
})