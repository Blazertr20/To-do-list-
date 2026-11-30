let cards = [];//the one being edited
let studyDeck = [];//copy user is studying
let currentCardIndex = 0;//which card is showing in taker mode
let flipTimerInterval;
let flipStart = 0;
let flipElapsed = 0;
let flipStopped = true;
let thinkTimes = [];
let knownCount = 0;
let missedCount = 0;


const creatorView = document.getElementById("creator-view");
const quizTitleInput = document.getElementById("quiz-title-input");
const cardList = document.getElementById("Card-list");
const cardCountEl = document.getElementById("card-count");
const addCardBtn = document.getElementById("addcard-btn");
const studyBtn = document.getElementById("study-btn");
const saveDeckBtn = document.getElementById("save-deck");
const savedDecksList = document.getElementById("saved-decks-list");
const studyView = document.getElementById("study-view");
const flashcardEl = document.getElementById("flashcard");
const questionEl = document.getElementById("question");
const answerEl = document.getElementById("answer");
const cardProgress = document.getElementById("card-progress");
const studyTitle = document.getElementById("study-title");
const flipTimerEl = document.getElementById("flip-timer");
const resultsScreen = document.getElementById("results-screen");
const resultsText = document.getElementById("results-text");


function shuffleArray(array){
    for(let i = array.length - 1; i > 0; i--){
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

//flip button
document.getElementById("flip-card").addEventListener("click", () =>{
    flashcardEl.classList.toggle("is-flipped");
    if(flashcardEl.classList.contains("is-flipped")){
        stopFlipTimer();
    } else {
        startFlipTimer();
    }
});


//click to flip

flashcardEl.addEventListener("click", () => {
    flashcardEl.classList.toggle("is-flipped");
    if(flashcardEl.classList.contains("is-flipped")){
        stopFlipTimer();

    }else {
        startFlipTimer();
    }
});

//taking mode

function showCard(){
    const card = studyDeck[currentCardIndex];
    questionEl.textContent = card.question;
    answerEl.textContent = card.answer;
    flashcardEl.classList.remove("is-flipped");
    cardProgress.textContent = `Card ${currentCardIndex + 1} / ${studyDeck.length}`;

    startFlipTimer();
}

// start studying

function startStudy(){
    if(cards.length === 0){
        alert("Add at least one card first!");
        return;
    }
    currentCardIndex = 0;
    studyDeck = cards.map(c => ({...c}));
    studyTitle.textContent = quizTitleInput.value.trim() || "Flashcard Quiz";

    document.getElementById("creator-frills").style.display = "none";
    document.getElementById("study-frills").style.display = "inline-block";
    creatorView.style.display ="none";
    studyView.style.display = "block";

    //switch modes
    creatorView.style.display = "none";
    studyView.style.display = "block";
    thinkTimes = new Array(studyDeck.length).fill(null);
    showCard();
}

function startFlipTimer(){
    clearInterval(flipTimerInterval);
    flipStart = Date.now();
    flipElapsed = 0;
    flipStopped = false;
    flipTimerEl.textContent = "Think time: 0.0s";

    flipTimerInterval = setInterval(() => {
        flipElapsed = (Date.now() - flipStart) / 1000;
        flipTimerEl.textContent = `Think time: ${flipElapsed.toFixed(1)}s`;
    }, 100);

}

function stopFlipTimer(){
   if(flipStopped) return;
   clearInterval(flipTimerInterval);
   flipElapsed = (Date.now() - flipStart) / 1000;

   if(thinkTimes[currentCardIndex] === null){
    thinkTimes[currentCardIndex] = flipElapsed; 
   }
   flipTimerEl.textContent = `Thought for ${flipElapsed.toFixed(1)}s`;
   flipStopped = true;
}

function resetFlipTimer(){
    clearInterval(flipTimerInterval);
    flipStart = 0;
    flipElapsed = 0;
    flipStopped = true;
    flipTimerEl.textContent = "Think time: 0.0s";

}



//adding cards

addCardBtn.addEventListener("click", () => {
    const qText = document.getElementById("new-question").value.trim();
    const aText = document.getElementById("new-answer").value.trim();

    if(!qText){ alert("Please enter a question!"); return;}
    if(!aText){ alert("Please enter an answer!"); return;}

    cards.push({question: qText, answer: aText});
    document.getElementById("new-question").value = "";
    document.getElementById("new-answer").value = "";

    updateCardList();
})

function updateCardList(){
    cardList.innerHTML= "";
    cards.forEach((card, index) => {
        const li = document.createElement("li");
        const textSpan = document.createElement("span");
        textSpan.textContent = `${index + 1}. ${card.question}`;
        li.appendChild(textSpan);

        const deleteBtn = document.createElement("button");
        deleteBtn.innerHTML = "X";
        deleteBtn.classList.add("delete-btn");
        deleteBtn.addEventListener("click", () => {
            cards.splice(index, 1);
            updateCardList();
        });
        li.appendChild(deleteBtn);
        cardList.appendChild(li);
    });
    cardCountEl.textContent = `${cards.length} card${cards.length === 1 ? "" : "s"}`;
}


document.getElementById("next-card").addEventListener("click", () => {
    currentCardIndex = (currentCardIndex + 1) % studyDeck.length;
    showCard();
});

document.getElementById("prev-card").addEventListener("click", () => {
    currentCardIndex = (currentCardIndex-1 + studyDeck.length) % studyDeck.length;
    showCard();
});

document.getElementById("shuffle-card").addEventListener("click", () => {
    shuffleArray(studyDeck);
    currentCardIndex = 0;
    showCard();
});

document.getElementById("back-to-creator").addEventListener("click", () => {
    document.getElementById("study-frills").style.display = "none";
    document.getElementById("creator-frills").style.display = "inline-block";
    stopFlipTimer();
    studyView.style.display = "none";
    creatorView.style.display = "block";
});
studyBtn.addEventListener("click", startStudy);

//save ur decks dawg

function renderSavedDecks(){
    savedDecksList.innerHTML = "";
    const savedDecks = JSON.parse(localStorage.getItem("myDecks")) || [];
  
    savedDecks.forEach(deck => {
        const li = document.createElement("li");
        const titleSpan = document.createElement("span");
        titleSpan.textContent = deck.title;
        li.appendChild(titleSpan);

        const btnContainer = document.createElement("div");

        const loadBtn = document.createElement("button");
        loadBtn.innerText = "Load";
        loadBtn.classList.add("load-btn");
        loadBtn.onclick = () => loadDeck(deck);

        const deleteBtn = document.createElement("button");
        deleteBtn.innerText = "X";
        deleteBtn.classList.add("delete-saved-btn");
        deleteBtn.onclick = () => deleteSavedDeck(deck.id);

        btnContainer.appendChild(loadBtn);
        btnContainer.appendChild(deleteBtn);
        li.appendChild(btnContainer);

        savedDecksList.appendChild(li);

    });
}


function loadDeck(deckObj){
    cards = [...deckObj.cards];
    quizTitleInput.value = deckObj.title;
    updateCardList();
    alert(`Loaded "${deckObj.title}" Study it or edit it.`);

}

function deleteSavedDeck(id){
    if(!confirm("Are u sure u wanna delete the deck?")) return;
    
    let savedDecks = JSON.parse(localStorage.getItem("myDecks")) || [];
    savedDecks = savedDecks.filter(d => d.id !== id);
    localStorage.setItem("myDecks", JSON.stringify(savedDecks));
    renderSavedDecks();

}

//save deck
saveDeckBtn.addEventListener("click", () => {
    if(cards.length === 0){
        alert("You need at least one card before saving ur deck");
        return;
    }
    const title = quizTitleInput.value.trim() || "Untitled Deck";
    const savedDecks = JSON.parse(localStorage.getItem("myDecks")) || [];

    savedDecks.push({ id: Date.now(), title, cards});
    localStorage.setItem("myDecks", JSON.stringify(savedDecks));

    alert(`"${title}" has been saved!`);
    renderSavedDecks();
});


studyView.style.display = "none";

updateCardList();
renderSavedDecks();