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
let studySessionStart = 0;
let missedCards = [];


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

function formatTime(seconds) {
    seconds = Math.round(seconds);
    if (seconds < 60) return `${seconds}`;
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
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

    knownCount = 0;
    missedCount = 0;
    missedCards = [];
    studySessionStart = Date.now();


    document.getElementById("creator-frills").style.display = "none";
    document.getElementById("study-frills").style.display = "inline-block";
    creatorView.style.display ="none";
    resultsScreen.style.display ="none";
    flashcardEl.style.display = "block";
    studyView.style.display = "block";

    document.querySelector("#study-view .btn-row").style.display = "flex";
    
    thinkTimes = new Array(studyDeck.length).fill(null);
    showCard();
}


document.getElementById("got-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    knownCount++;
    advanceCard();
});

document.getElementById("missed-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    missedCount++;
    const currentCard = studyDeck[currentCardIndex];
    studyDeck.push(currentCard);
    thinkTimes.push(null);
    missedCards.push(currentCard);

    document.getElementById("card-progress").textContent = `Card ${currentCardIndex + 1} / ${studyDeck.length}`;
    advanceCard();
});

function advanceCard(){
    currentCardIndex++;

    if(currentCardIndex >= studyDeck.length) {
        showResults();
    } else {
        showCard ();
    }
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

function showResults() {
    clearInterval(flipTimerInterval);

    flashcardEl.style.display = "none";
    document.querySelector("#study-view .btn-row").style.display ="none";
    cardProgress.style.display = "none";
    flipTimerEl.style.display = "none";

    const uniqueCards = cards.length;
    const firstTryKnown = uniqueCards - missedCount;

    resultsText.textContent = `You knew ${firstTryKnown} out of ${uniqueCards} cards on the first try!`;

    const totalMs = Date.now() - studySessionStart;
    const totalSec = totalMs / 1000;
    document.getElementById("total-time").textContent = formatTime(totalSec);
    
    const recorded = thinkTimes.filter(t => t !== null);
    if (recorded.length > 0) {
        const avg = recorded.reduce((sum, t) => sum + t, 0) / recorded.length;
        document.getElementById("avg-time").textContent = formatTime(avg);
    } else {
        document.getElementById("avg-time").textContent = "-";
    }

    document.getElementById("study-missed-btn").style.display =
    missedCount > 0 ? "inline-block" : "none";

    resultsScreen.style.display = "block";
}

document.getElementById("restart-study-btn").addEventListener("click", () => {
    startStudy();
});

document.getElementById("next-card").addEventListener("click", advanceCard);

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

document.getElementById("results-back-btn").addEventListener("click", () => {
    document.getElementById("study-frills").style.display = "none";
    document.getElementById("creator-frills").style.display = "inline-block";
    resultsScreen.style.display = "none";
    studyView.style.display = "none";
    creatorView.style.display = "block";
});

studyView.style.display = "none";
resultsScreen.style.display = "none";

document.getElementById("study-missed-btn").addEventListener("click", () => {
    if(missedCards.length === 0) return;
    
    cards = missedCards.map(c => ({...c}));
    updateCardList();
    startStudy();
});

const darkBtn = document.getElementById("dark-mode-btn");
const savedTheme = localStorage.getItem("theme") || "light";
document.body.dataset.theme = savedTheme;
darkBtn.textContent = savedTheme === "dark" ? "light" : "dark";

darkBtn.addEventListener("click", () => {
    const next = document.body.dataset.theme === "dark" ? "light" : "dark";
    document.body.dataset.theme = next;
    localStorage.setItem("theme", next);
    darkBtn.textContent = next === "dark" ? "light" : "dark";
});

updateCardList();
renderSavedDecks();