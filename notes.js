const notesContainer = document.querySelector(".notes-container");
const createBtn = document.getElementById("create-note-btn");
const noteTemplate = document.getElementById("note-template");
const savedNotesList = document.getElementById("saved-notes-list");
const searchBar = document.getElementById("search-bar");
const clearAllBtn = document.getElementById("clear-all-btn");


let notes = [];
let savedNotes = JSON.parse(localStorage.getItem("myNotes")) || [];


function saveNotes() {
    localStorage.setItem("notes", JSON.stringify(notes));
}

function loadNotes() {
    const saved = localStorage.getItem("notes");
    if(saved == null) {
        notes = [];
    }else{
        notes = JSON.parse(saved);
    }
}

function showToast(message, isError = false) {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.classList.add("toast");

    if (isError) {
        toast.classList.add("error");
    }

    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.classList.add("show"), 10);

    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function makeNoteElement(text, index) {
    const clone = noteTemplate.content.cloneNode(true);
    const wrapper = clone.querySelector(".note-wrapper");
    const inputBox = clone.querySelector(".input-box");
    const saveBtn = clone.querySelector(".save-note-btn");
    const titleInput = clone.querySelector(".note-title-input");
    const tagInput = clone.querySelector(".note-tag-input");
    const wordCountEl = clone.querySelector(".word-count");

    inputBox.innerText = text;
    wrapper.dataset.index = index;

    inputBox.addEventListener("input", function() {
        const i = Number(wrapper.dataset.index);
        notes[i].text = inputBox.innerText;
        saveNotes();
        updateWordCount(inputBox, wordCountEl);
    });

   
// save ur notes
    saveBtn.addEventListener("click", function() {
        if(inputBox.innerText.trim() == "") {
            showToast("Write smth first :))!", true);
            return;
        }

        const typedTitle = titleInput.value.trim();
        const noteTitle = typedTitle || "Untitled Note";

        let typedTag = tagInput.value.trim();
        if (typedTag !== "" && !typedTag.startsWith("#")) {
            typedTag = "#" + typedTag;
        }
        const noteText = inputBox.innerText;
        const i =Number(wrapper.dataset.index);

        const existing = notes[i]?.savedNotesList
        ? savedNotes.find(n => n.id === notes[i].savedId)
        : null;

        if (existing) {
            existing.title = noteTitle;
            existing.tag = typedTag;
            existing.text = noteText;
            localStorage.setItem("myNotes", JSON.stringify(savedNotes));
            showToast(`"${noteTitle} has been updated :)) "`);
            renderSavedNotes();
            return;

        }

        const newId = Date.now() + Math.random();
            savedNotes.push({
            id: Date.now(),
            title: noteTitle,
            tag: typedTag,
            text: noteText
        });

    
        localStorage.setItem("myNotes", JSON.stringify(savedNotes));
        notes[i].savedId = newId;
        saveNotes();

        showToast(`"${noteTitle}" has been saved >_ < `);
        searchBar.value="";
        renderSavedNotes();
        
        notes[i].savedId = null;
        saveNotes();
        
        titleInput.value="";
        tagInput.value = "";
    });
    return clone;
}

function updateWordCount(inputBox, wordCountEl) {
    const text = inputBox.innerText.trim();
    if(text === "") {
        wordCountEl.textContent = "0 words";
        return;
    }

    const words = text.split(/\s+/).length;
    wordCountEl.textContent = words + (words === 1 ? " word" : " words");
}

function renderAllNotes(){
    notesContainer.innerHTML = "";

     for (let i = 0; i < notes.length; i++) {
        const el = makeNoteElement(notes[i].text, i);
        notesContainer.appendChild(el);
    }
   
}


createBtn.addEventListener("click", function() {
    notes.push({ text: "" });
    renderAllNotes();

    const allBoxes = notesContainer.querySelectorAll(".input-box");
    const lastBox = allBoxes[allBoxes.length -1];
    lastBox.focus();

    saveNotes();
});

notesContainer.addEventListener("click", function(e) {
    if(e.target.tagName == "IMG" && e.target.classList.contains("delete-btn")) {
        const wrapper = e.target.closest(.note-wrapper);
        
        if(wrapper.id === "project-links-box") {
            wrapper.remove();
            return;
        }
        
        const i = Number(wrapper.dataset.index);
        if(Number.isNaN(i)) return;
        notes.splice(i, 1);
        renderAllNotes();
        saveNotes();
    } 
});

//loading old notes

function renderSavedNotes(searchTerm = "") {
    savedNotesList.innerHTML = "";

    const filteredNotes = savedNotes.filter(note => {
        const term = searchTerm.toLowerCase();
        const matchTitle = note.title.toLowerCase().includes(term);
        const matchTag = note.tag ? note.tag.toLowerCase().includes(term) : false;
        const matchText = note.text.toLowerCase().includes(term);

        return matchTitle || matchTag || matchText
    });

    if (filteredNotes.length === 0) {
        const emptyLi = document.createElement("li");
        emptyLi.textContent = "No notes were found :( ";
        emptyLi.style.justifyContent = "center";
        emptyLi.style.color = "#888";
        savedNotesList.appendChild(emptyLi);
        return;
    }

    filteredNotes.forEach(note => {
        const li = document.createElement("li");

        const infoContainer = document.createElement("div");
        infoContainer.style.display = "flex";
        infoContainer.style.alignItems = "center";

        const titleSpan = document.createElement("span");
        titleSpan.textContent = note.title;
        infoContainer.appendChild(titleSpan);
        
        if (note.tag) {
            const tagSpan = document.createElement("span");
        tagSpan.textContent = note.tag;    
        tagSpan.classList.add("tag-badge");
        tagSpan.onclick = () => {
            searchBar.value = note.tag;
            renderSavedNotes(note.tag);

        };
         infoContainer.appendChild(tagSpan);
        }
        
        li.appendChild(infoContainer);
        const btnContainer = document.createElement("div");
        const loadBtn = document.createElement("button");
        loadBtn.innerText = "Load";
        loadBtn.classList.add("load-btn");
        loadBtn.onclick = () => loadNote(note);

        const deleteBtn = document.createElement("button");
        deleteBtn.innerText = "X";
        deleteBtn.classList.add("delete-saved-btn");
        deleteBtn.onclick = () => deleteSavedNote(note.id);

        btnContainer.appendChild(loadBtn);
        btnContainer.appendChild(deleteBtn);
        li.appendChild(btnContainer);

        savedNotesList.appendChild(li);
        
    });

}

//load the notes
function loadNote(noteObj) {
    notes.push({ text: noteObj.text});
    renderAllNotes();

    const allWrappers = notesContainer.querySelectorAll(".note-wrapper");
    const lastWrapper = allWrappers[allWrappers.length - 1];

    const titleInput = lastWrapper.querySelector(".note-title-input");
    const tagInput = lastWrapper.querySelector(".note-tag-input");
    const inputBox = lastWrapper.querySelector(".input-box");
    const wordCountEl = lastWrapper.querySelector(".word-count");

    titleInput.value = noteObj.title;
    if (noteObj.tag) {
        tagInput.value = noteObj.tag;
    }

    updateWordCount(inputBox, wordCountEl);

    saveNotes();
    showToast(`Loaded "${noteObj.title}"!`);
}

//delete saved notes 

function deleteSavedNote(id) {
    if (!confirm("Are u sure u wanna delete u saved note?")) return;

    savedNotes = savedNotes.filter(n => n.id !== id);
    localStorage.setItem("myNotes", JSON.stringify(savedNotes));
    renderSavedNotes();

}

searchBar.addEventListener("input", function() {
    const searchTerm = searchBar.value;
    renderSavedNotes(searchTerm);
});

clearAllBtn.addEventListener("click", function() {
    if(confirm("Are u sure u wanna delete all ur notes, urr not gonna get em back")) {
        notes = [];
        savedNotes = [];
        localStorage.removeItem("notes");
        localStorage.removeItem("myNotes");

        searchBar.value = "";
        renderAllNotes();
        renderSavedNotes();
        showToast("All ur notes have been deleted");
    }
});

//shortcuts project links
const helpBtn = document.getElementById("help-btn");
const projectTemplate = document.getElementById("project-template");
const myProjects = [
    {name: "Home aka to-do list", link: "todo.html"},
    {name: "Pomodoro", link: "pomodoro.html"},
    {name: "Quizmaker", link: "quizlet.html"},
    {name: "Flashcards", link: "flashcard.html"},
    {name: "About the creator", link:"about.html"}
];

helpBtn.addEventListener("click", function() {
    if(document.getElementById("project-links-box")) {
        showToast("Project box is open already!", true);
        return;
    }
    const clone = projectTemplate.content.cloneNode(true);
    const wrapper = clone.querySelector(".note-wrapper");
    wrapper.id = "project-links-box";
    const list = clone.querySelector("#project-links-list");

    myProjects.forEach(project => {
        const li = document.createElement("li");
        li.classList.add("project-item");


        const a =document.createElement("a");
        a.href = project.link;
        a.textContent = project.name;
        a.classList.add("project-link");
        li.appendChild(a);
        list.appendChild(li);
    });


    notesContainer.appendChild(clone);
});


loadNotes();
renderAllNotes();
renderSavedNotes();