const freeSurfing = document.getElementById('freeSurfing');
const structuredSurfing = document.getElementById('structuredSurfing');

const feedArea = document.querySelector('.feedArea');
const createDocumentBtn = document.getElementById('createDocumentBtn');

freeSurfing.addEventListener('click', async () => {
    const someDocumentsRequest = await fetch("/decorateTheFeedWithDocuments");
    const someDocuments = await someDocumentsRequest.json();
    showLoadedDocuments(someDocuments);
})

function showLoadedDocuments(truck) {
    //Documents are loaded on a truck, and the truck here is an array. The funciton will loop that function and show them inside the feed.
    if (!(Array.isArray(truck))) return alert("An error occured, please try again!");
    
    for (let i )
}