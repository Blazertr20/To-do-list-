const notesContainer = document.querySelector(".notes-container");
const createBtn = document.querySelector(".btn");
const noteTemplate = document.getElementById("note-template");

let notes = [];

function saveNotes() {
    localStorage.setItem("notes", JSON.stringifyy(notes));
}

function loadNotes() {
    const saved = localStorage.getItem("notes");
    if (saved == null) {
        notes = [];
    } else {
        notes = JSON.parse(saved);
    }
}

function makeNoteElement(text, index){
    const clone = noteTemplate.content.cloneNode(true);
    const wrapper = clone.querySelector(".note-wrapper");
    const inputBox = clone.querySelector(".input-box");

    inputBox.innerText = text;
    wrapper.dataset.index = index;

    inputBox.addEventListener("input", function() {
        const i = Number(wrapper.dataset.index);
        notes[i].text = inputBox.innerText;
        saveNotes();
    });

    return clone;
}

function renderAllNotes() {
    notesContainer.innerHTML = "";
    for (let i = 0; i < notes.length; i++) {
        const el = makeNoteElement(notes[i].text, i);
        notesContainer.appendChild(el);
    }
}

//me when i add a new note

createBtn.addEventListener("click", function() {
    notes.push({ text: ""});
    renderAllNotes();

    const allBoxes = notesContainer.querySelectorAll(".input-box");
    const lastBox = allBoxes[allBoxes.length - 1];
    lastBox.focus();

    saveNotes();

});

notesContainer.addEventListener("click", function(e) {
    if (e.target.tagName == "IMG") {
        if (e.target.classList.contains("delete-btn")) {
            const wrapper = e.target.parentElement;
            const i = Number(wrapper.dataset.index);
            notes.splice(i, 1);

            renderAllNotes();
            saveNotes();
        }
    }
});

document.addEventListener("keydown", function(event) {
    if(event.key == "Enter") {
        if (event.target.isContentEditable) {
            document.execCommand("insertLineBreak");
            event.preventDefault();
        }
    }
});


//start up shiz
loadNotes();
renderAllNotes();