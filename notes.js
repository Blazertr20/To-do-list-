const notesContainer = document.querySelector(".notes-container");
const createBtn = document.getElementById("create-note-btn");
const noteTemplate = document.getElementById("note-template");
const savedNotesList = document.getElementById("saved-notes-list");
const searchBar = document.getElementById("search-bar");
const clearAllBtn = document.getElementById("clear-all-btn");


let notes = [];
let savedNotes = (JSON.parse(localStorage.getItem("myNotes")) || []).map(n => ({
    pinned: false,
    editedAt: null,
    ...n,
}));
let recentIds = JSON.parse(localStorage.getItem("recentNotes")) || [];
function saveRecentIds() {
    localStorage.setItem("recentNotes", JSON.stringify(recentIds));
}

const TEMPLATES = {
    study: {
        title: "Cornell Notes - " + new Date().toLocaleDateString(),
        tag: "#cornell",
        body: 
    `Date: ${new Date().toLocaleDateString()}
    Topic: 

    ____________________________________
    
    CUES / QUESTIONS  |  NOTES
    ____________________________________
                       
                       |
                       |
                       |

    _____________________________________

    SUMMARY:

    _____________________________________
    `
    },
    meeting: {
        title: "Meeting - " + new Date().toLocaleDateString(),
        tag: "#meeting",
        body: "Attending:\n- \n\nAgenda:\n- \n\nNotes:\n\n\nAction items:\n- [ ]"
    }, 
 outline: {
        title: "Outline - " + new Date().toLocaleDateString(),
        tag: "#outline",
        body:
`I. Main Topic 
  A. Subtopic
    1. blahhh
    2. blehhh
         a. Sub-blehhh
         b. Sub-blahhh

 II. Main topic
  A. Subtopic
    1. wawa
    2. wawa 

III. Main Topic
   A. Subtopic
    1. tch tch
    2. still got it

`

    },

    mindmap: {
        title: "Mind Map -" + new Date().toLocaleDateString(),
        tag: "#mindmap",
        body: 

     `   
                       [__________________]
                       |                  |
                       |   CENTRAL IDEA   |
                       |                  |
                       [__________________]
                                 |
                                 |
                                 |
        ________________________________________________
        |                                               |
        |                                               |
        v                                               v
    [__________________]                        [__________________]    
    | Branch Idea 1    |                        |  Branch Idea 2   |
    [__________________]                        [__________________]
               |                                            |
               |                                            |
           ________                                     __________
           |       |                                    |         |
           v       v                                    v         v
        sub        sub                                 sub        sub

    Connections 
    -
    -
    -
    `
    }

};

function saveNotes() {
    localStorage.setItem("notes", JSON.stringify(notes));
}

let _autosaveTimer = null;
function scheduleAutosave() {
    clearTimeout(_autosaveTimer);
    _autosaveTimer = setTimeout(() => {
        saveNotes();
    }, 400);
}

//import-export///

document.getElementById("export-btn").addEventListener("click", () => {
    if (savedNotes.length === 0) {
        showToast("Nothing to import yet, lock in first twin!", true);
        return;
    }
    const data = JSON.stringify(savedNotes, null, 2);
    const blob = new Blob([data], {type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `imole-notes-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${savedNotes.length} notes :)) `);
});

document.getElementById("import-btn").addEventListener("click", () => {
    document.getElementById("import-input").click();
});

//when user picks a file mergr it with saved notes
document.getElementById("import-input").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        try{
            const imported = JSON.parse(reader.result);
            if(!Array.isArray(imported)) {
                throw new Error("File is not a not array");
            }

            //if note id is alerady in saved notes skip
            const existingIds = new Set(savedNotes.map(n => n.id));
            const fresh = imported.filter(n => {
                return n&& typeof n === "object"
                && typeof n.title === "string"
                && typeof n.text === "string"
                && !existingIds.has(n.id);
            })
            .map(n => ({...n, pinned: n.pinned === true,
                editedAt: n.editedAt || Date.now(),
            }));

            
            if (fresh.length === 0) {
                showToast("No new notes to restore", true);
                return;
            }
            savedNotes.push(...fresh);
            localStorage.setItem("myNotes", JSON.stringify(savedNotes));
            renderSavedNotes();
            showToast(`Restored ${fresh.length} notes :)) `);
        } catch(err) {
            showToast ("Invalid file :(( ", true);
        
        }
        e.target.value = "";
    };
    reader.onerror = () => {
        showToast("Couldn't read the file :(( ", true);
        e.target.value = "";
    };
    reader.readAsText(file);
});

function loadNotes() {
    const saved = localStorage.getItem("notes");
    if(saved == null) {
        notes = [];
    }else{
        notes = JSON.parse(saved);
    }

}

//cuter alerts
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

function showToastUndo(message, onUndo) {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.classList.add("toast");

    const textSpan = document.createElement("span");
    textSpan.textContent = message;
    toast.appendChild(textSpan);

    const undoBtn = document.createElement("button");
    undoBtn.textContent = "Undo";
    undoBtn.classList.add("toast-undo");
    undoBtn.onclick = () => {
        onUndo();
        toast.remove();
    };
    toast.appendChild(undoBtn);
    container.appendChild(toast);
    setTimeout(() => toast.classList.add("show"), 10);
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 300);
    }, 5000);
}

function makeNoteElement(text, index) {
    const clone = noteTemplate.content.cloneNode(true);
    const wrapper = clone.querySelector(".note-wrapper");
    const inputBox = clone.querySelector(".input-box");
    const saveBtn = clone.querySelector(".save-note-btn");
    const titleInput = clone.querySelector(".note-title-input");
    const fsBtn = clone.querySelector(".fullscreen-btn");
    const tagInput = clone.querySelector(".note-tag-input");
    const wordCountEl = clone.querySelector(".word-count");

    inputBox.innerText = text;
    updateWordCount(inputBox, wordCountEl);
    wrapper.dataset.lastSaved = text;
    wrapper.dataset.index = index;
    wrapper.classList.remove("dirty");



    inputBox.addEventListener("input", function() {
        const i = Number(wrapper.dataset.index);
        notes[i].text = inputBox.innerText;
        scheduleAutosave();
        updateWordCount(inputBox, wordCountEl);
        if(inputBox.innerText === wrapper.dataset.lastSaved) {
            wrapper.classList.remove("dirty");
        } else {
            wrapper.classList.add("dirty");
        }
        
    });

    fsBtn.addEventListener("click", () => {
        const isFull = wrapper.classList.contains("fullscreen");
        document.querySelectorAll(".note-wrapper.fullscreen")
         .forEach(w => w.classList.remove("fullscreen"));
         if(!isFull) {
            wrapper.classList.add("fullscreen");
            inputBox.focus();
         }
    });

// save ur notes
    saveBtn.addEventListener("click", function() {
        if(inputBox.innerText.trim() == "") {
            showToast("Write smth first :))!", true);
            return;
        }

        const typedTitle = titleInput.value.trim();
        const noteText = inputBox.innerText;

        const firstLine = noteText.split("\n")[0].trim();
        const autoTitle = firstLine.length > 40
        ? firstLine.slice(0, 40) + "…"
        : firstLine;
        const noteTitle = typedTitle || autoTitle || "Untitled Note";

        let typedTag = tagInput.value.trim();
        if (typedTag !== "" && !typedTag.startsWith("#")) {
            typedTag = "#" + typedTag;
        }
       
        const i =Number(wrapper.dataset.index);

        const existing = notes[i]?.savedId
        ? savedNotes.find(n => n.id === notes[i].savedId)
        : null;

        if (existing) {
            existing.title = noteTitle;
            existing.tag = typedTag;
            existing.text = noteText;
            existing.editedAt = Date.now();
            localStorage.setItem("myNotes", JSON.stringify(savedNotes));
            showToast(`"${noteTitle} has been updated :)) "`);
            renderSavedNotes();
            wrapper.dataset.lastSaved = noteText;
            wrapper.classList.remove("dirty");
            return;

        }

        const newId = Date.now() + Math.random();
            savedNotes.push({
            id: newId,
            title: noteTitle,
            tag: typedTag,
            text: noteText,
            pinned: false,
            editedAt: Date.now(),
        });

        

    
        localStorage.setItem("myNotes", JSON.stringify(savedNotes));
        notes[i].savedId = newId;
        saveNotes();

        showToast(`"${noteTitle}" has been saved >_ < `);
        searchBar.value="";
        renderSavedNotes();
        
        notes[i].savedId = null;
        saveNotes();

        wrapper.classList.remove("dirty");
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

function textStats(text) {
    const trimmed = (text || "").trim();
    if (!trimmed) return { words: 0, chars:0 };
    return {
        words: trimmed.split(/\s+/).length,
        chars: trimmed.length,
    };
}

function renderStats() {
    const totalNotes = savedNotes.length;
    const pinnedCount = savedNotes.filter(n => n.pinned).length;
    const totalWords = savedNotes.reduce((sum, n) => {
        const t = (n.text || "").trim();
        return sum + (t ? t.split(/\s+/).length : 0);
    }, 0);
    document.getElementById("stat-notes").textContent = totalNotes;
    document.getElementById("stat-words").textContent = totalWords;
    document.getElementById("stat-pinned").textContent = pinnedCount;
}

function renderTagFilter() {
    const select = document.getElementById("tag-filter");
    const current = select.value;
    const tags = [...new Set (
        savedNotes.map(n => n.tag).filter(Boolean)
    )].sort((a, b) => a.localeCompare(b));

    while (select.options.length > 1) {
        select.remove(1);
    }
    tags.forEach(tag => {
        const opt = document.createElement("option");
        opt.value = tag;
        opt.textContent = tag;
        select.appendChild(opt);

    });
    select.value = tags.includes(current) ? current : "";
}

async function copyNote(note) {
    const parts = [note.title];
    if (note.tag) parts.push(note.tag);
    parts.push("", note.text);
    const payload = parts.join("\n").trim();

    try{
        await navigator.clipboard.writeText(payload);
        showToast(`Copied "${note.title}"`);
    } catch (err) {
        const ta = document.createElement("textarea");
        ta.value = payload;
        document.body.appendChild(ta);
        ta.select();
        try {
            document.execCommand("copy");
            showToast(`Copied "${note.title}"`);
        } catch (e) {
            showToast("Couldn't copy D:", true);
        }
        ta.remove();
    }
}
 
function renderAllNotes(){
    notesContainer.innerHTML = "";

     for (let i = 0; i < notes.length; i++) {
        const el = makeNoteElement(notes[i].text, i);
        notesContainer.appendChild(el);
    }
   
}

function togglePin(id) {
    const note = savedNotes.find(n => n.id === id);
    if(!note) return;
    note.pinned = !note.pinned;
    localStorage.setItem("myNotes", JSON.stringify(savedNotes));
    renderSavedNotes(searchBar.value);

    showToast(note.pinned ? `Pinned "${note.title}"` : `Unpinned "${note.title}"`);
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
        const wrapper = e.target.closest(".note-wrapper");
        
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
    renderTagFilter();
    renderStats();
    savedNotesList.innerHTML = "";
    const tagFilter = document.getElementById("tag-filter").value;
    const filteredNotes = savedNotes.filter(note => {
        if (tagFilter && note.tag !== tagFilter) return false;
        const term = searchTerm.toLowerCase();
        const matchTitle = note.title.toLowerCase().includes(term);
        const matchTag = note.tag ? note.tag.toLowerCase().includes(term) : false;
        const matchText = note.text.toLowerCase().includes(term);
        return matchTitle || matchTag || matchText;
    });

    const sortMode = document.getElementById("sort-select").value;
    const sorted = sortNotes(filteredNotes, sortMode);
    const emptyState = document.getElementById("empty-state");
    if (filteredNotes.length === 0) {
        savedNotesList.hidden = true;
        emptyState.hidden = false;
        return;
    }
    savedNotesList.hidden = false;
    emptyState.hidden = true;
    sorted.forEach(note => {
        const li= document.createElement("li");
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

        const stats = textStats(note.text);
        const statsSpan = document.createElement("span");
        const btnContainer = document.createElement("div");
        statsSpan.classList.add("note-stats");
        statsSpan.textContent = ` . ${stats.words}w . ${stats.chars}c`;
        infoContainer.appendChild(statsSpan);
        li.appendChild(infoContainer);
        const pinBtn = document.createElement("button");
        pinBtn.textContent = note.pinned ?  "★" : "☆";
        pinBtn.classList.add("pin-btn");
        if (note.pinned) pinBtn.classList.add("pinned");
        pinBtn.title = note.pinned ? "Unpin" : "Pin to top";
        pinBtn.onclick = () => togglePin(note.id);

        const loadBtn = document.createElement("button");
        loadBtn.innerText = "Load";
        loadBtn.classList.add("load-btn");
        loadBtn.onclick = () => loadNote(note);

        const deleteBtn = document.createElement("button");
        deleteBtn.innerText = "X";
        deleteBtn.classList.add("delete-saved-btn");
        deleteBtn.onclick = () => deleteSavedNote(note.id);
        
        const copyBtn = document.createElement("button");
        copyBtn.innerText =  "Copy";
        copyBtn.classList.add("copy-btn");
        copyBtn.onclick = () => copyNote(note);

        const dupBtn = document.createElement("button");
        dupBtn.innerText = "Dup";
        dupBtn.classList.add("dup-btn");
        dupBtn.onclick = () => duplicateNote(note.id);


        btnContainer.appendChild(pinBtn);
        btnContainer.appendChild(loadBtn);
        btnContainer.appendChild(copyBtn);
        btnContainer.appendChild(dupBtn);
        btnContainer.appendChild(deleteBtn);
        li.appendChild(btnContainer);
        savedNotesList.appendChild(li);
        
    });
}

function renderRecentNotes() {
    const container = document.getElementById("recent-list");
    if (!container) return;

    const recent = recentIds
    .map(id => savedNotes.find(n => n.id === id))
    .filter(Boolean);
    container.innerHTML = "";
    const section = document.getElementById("recent-section");
    if(recent.length === 0) {
        section.hidden = true;
        return;
    }
    section.hidden = false;
    recent.forEach(note => {
        const li = document.createElement("li");
        li.classList.add("recent-item");
        const link = document.createElement("button");
        link.classList.add("recent-link");
        link.textContent = note.title;
        link.onclick = () => loadNote(note);
        li.appendChild(link);
        container.appendChild(li);
    });
}


//load the notes
function loadNote(noteObj) {
    notes.push({ text: noteObj.text, savedId: noteObj.id});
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
    lastWrapper.dataset.lastSaved = noteObj.text;
    lastWrapper.classList.remove("dirty");
    saveNotes();
    showToast(`Loaded "${noteObj.title}"!`);
    recentIds = recentIds.filter(id => id !== noteObj.id);
    recentIds.unshift(noteObj.id);
    recentIds = recentIds.slice(0, 5);
    saveRecentIds();
    renderRecentNotes();
}

//delete saved notes 

function deleteSavedNote(id) {
    if (!confirm("Are u sure u wanna delete u saved note?")) return;

    savedNotes = savedNotes.filter(n => n.id !== id);
    notes.forEach(n => {if (n.savedId === id) n.savedId = null; });
    recentIds = recentIds.filter(x => x!== id);
    saveRecentIds();
    localStorage.setItem("myNotes", JSON.stringify(savedNotes));
    saveNotes();
    renderSavedNotes();
    renderRecentNotes();

}

searchBar.addEventListener("input", function() {
    const searchTerm = searchBar.value;
    renderSavedNotes(searchTerm);
});

document.getElementById("sort-select").addEventListener("change", () => {
    renderSavedNotes(searchBar.value);
});
document.getElementById("sort-select").addEventListener("change", (e) => {
    localStorage.setItem("sortMode", e.target.value);
    renderSavedNotes(searchBar.value);
});
document.getElementById("tag-filter").addEventListener("change", () => {
    renderSavedNotes(searchBar.value);
});
 
clearAllBtn.addEventListener("click", function() {
   if(savedNotes.length === 0 && notes.length === 0) {
    showToast("Nothing to clear", true);
    return;
   }
   if(!confirm("Are u sure u wanna delete all ur notes, they ain't coming back")) return;
   const backupNotes = [...notes];
   const backupSaved = [...savedNotes];

   notes = [];
   savedNotes = [];
   recentIds = [];
   saveRecentIds();
   localStorage.removeItem("notes");
   localStorage.removeItem("myNotes");
   searchBar.value = "";
   renderAllNotes();
   renderSavedNotes();


   showToastUndo("All notes deleted", () => {
    notes = backupNotes;
    savedNotes = backupSaved;
    saveNotes();
    recentIds = [];
    saveRecentIds();
    renderRecentNotes();
    localStorage.setItem("myNotes", JSON.stringify(savedNotes));
    renderAllNotes();
    renderSavedNotes();
    showToast("Restored!");
   });
});

document.getElementById("clear-unpinned-btn").addEventListener("click", function(){
    const pinned = savedNotes.filter(n => n.pinned);
    const unpinned = savedNotes.filter(n => !n.pinned);
    if (unpinned.length === 0) {
        showToast("No unpinned notes to delete", true);
        return;
    }

    if(!confirm(`Delete ${unpinned.length} unpinned notes? Pinned notes stay`)) return;
    const backupSaved = [...savedNotes];
    savedNotes = pinned;
    const remainingIds = new Set(pinned.map(n => n.id));
    notes.forEach(n => {
        if (n.savedId && !remainingIds.has(n.savedId)) n.savedId = null;
    });
    recentIds = recentIds.filter(id => remainingIds.has(id));
    saveRecentIds();
    localStorage.setItem("myNotes", JSON.stringify(savedNotes));
    saveNotes();
    renderSavedNotes();
    showToastUndo(`Deleted ${unpinned.length} unpinned notes`, () => {
        savedNotes = backupSaved;
        localStorage.setItem("myNotes", JSON.stringify(savedNotes));
        renderSavedNotes();
        showToast("Restored!");
    });

});

//help btn stuff
const helpBtn = document.getElementById("help-btn");
const shortcutModal= document.getElementById("shortcut-modal");
const closeModalBtn = document.getElementById("close-modal");

helpBtn.addEventListener("click", () => {
    shortcutModal.classList.add("open");
});
closeModalBtn.addEventListener("click", () => {
    shortcutModal.classList.remove("open");
});
shortcutModal.addEventListener("click", (e) => {
   if (e.target === shortcutModal) shortcutModal.classList.remove("open");
});
document.addEventListener("keydown", (e) => {
    if(e.key === "Escape") {
       if (shortcutModal.classList.contains("open")) {
        shortcutModal.classList.remove("open");
        return;
       }
       document.querySelectorAll(".note-wrapper.fullscreen")
       .forEach(w => w.classList.remove("fullscreen"));
       return;
    }
    if (e.shiftKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        createBtn.click();
        return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        const wrapper =document.activeElement?.closest?.(".note-wrapper");
        if(wrapper) {
            e.preventDefault();
            wrapper.querySelector(".save-note-btn")?.click();
        }
    }
    if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        const wrapper = document.activeElement?.closest?.(".note-wrapper");
        if (wrapper) {
            wrapper.querySelector(".save-note-btn")?.click();
        }
        return;
    }
})

// shortcut project links
const projectsBtn = document.getElementById("projects-btn");
const projectTemplate = document.getElementById("project-template");
const myProjects = [
    {name: "Home aka to-do list", link: "todo.html"},
    {name: "Pomodoro", link: "pomodoro.html"},
    {name: "Quizmaker", link: "quizlet.html"},
    {name: "Flashcards", link: "flashcard.html"},
    {name: "About the creator", link:"about.html"}
];

projectsBtn.addEventListener("click", function() {
    if(document.getElementById("project-links-box")){
        showToast("Project box is open already !", true);
        return;
    }
    const clone = projectTemplate.content.cloneNode(true);
    const wrapper = clone.querySelector(".note-wrapper");
    wrapper.id = "project-links-box";
    const list = clone.querySelector("#project-links-list");

    myProjects.forEach(project => {
        const li = document.createElement("li");
        li.classList.add("project-item");
        const a = document.createElement("a");
        a.href = project.link;
        a.textContent = project.name;
        a.classList.add("project-link");
        li.appendChild(a);
        list.appendChild(li);
    });
    notesContainer.appendChild(clone);
});

function sortNotes(list, mode) {
    const copy = [...list];
    switch (mode) {
        case "oldest":
        return copy.sort((a, b) => 
        (Number(b.pinned) - Number(a.pinned)) || (a.id - b.id)
        );
        case "title":
            return copy.sort ((a, b) => 
            (Number(b.pinned) - Number(a.pinned))
        || a.title.localeCompare(b.title, undefined, {sensitivity: "base"})
        );

        case "title-desc":
            return copy.sort((a, b) => 
            (Number(b.pinned) - Number(a.pinned))
        || b.title.localeCompare(a.title, undefined, { sensitivity: "base"}));

        case "newest" :
            default:
                return copy.sort((a,b) => 
                (Number(b.pinned) - Number(a.pinned)) || (b.id - a.id));

        case "edited":
                return copy.sort((a, b) => 
                (Number(b.pinned) - Number(a.pinned))
            || ((b.editedAt || 0) - (a.editedAt || 0)));

    }
}

function duplicateNote(id) {
    const original = savedNotes.find(n => n.id === id);
    if (!original) return;

    const copy = {
        ...original,
        id: Date.now() + Math.random(), 
        title: original.title + " (copy)",
        pinned: false,
        editedAt: Date.now(),
    };

    savedNotes.push(copy);
    localStorage.setItem("myNotes", JSON.stringify(savedNotes));
    renderSavedNotes(searchBar.value);
    showToast(`Duplicated "${original.title}"`);
}

//template stuff

const templateBtn = document.getElementById("template-btn");
const templateMenu = document.getElementById("template-menu");

templateBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    templateMenu.hidden = !templateMenu.hidden;
});

templateMenu.addEventListener("click", (e) => {
    const tplKey = e.target.dataset.template;
    if (!tplKey) return;
    const tpl = TEMPLATES[tplKey];
    if (!tpl) return;
    notes.push({ text: tpl.body });
    renderAllNotes();
    const allWrappers = notesContainer.querySelectorAll(".note-wrapper");
    const last = allWrappers[allWrappers.length - 1];

    last.querySelector(".note-title-input").value = tpl.title;
    last.querySelector(".note-tag-input").value = tpl.tag;
    last.querySelector(".input-box").focus();
    saveNotes();
    templateMenu.hidden = true;


});

document.addEventListener("click", (e) => {
    if (templateMenu.hidden) return;
    if (templateMenu.contains(e.target)) return;
    if (templateBtn.contains(e.target)) return;
    templateMenu.hidden = true;
});

//dark mode shiz
const darkBtn = document.getElementById("dark-mode-btn");
const savedTheme = localStorage.getItem("theme") || "light";
document.body.dataset.theme = savedTheme;
darkBtn.textContent = savedTheme === "dark" ? "Light" : "Dark";

darkBtn.addEventListener("click", () => {
    const next = document.body.dataset.theme === "dark" ? "light" : "dark";
    document.body.dataset.theme = next;
    localStorage.setItem("theme", next);
    darkBtn.textContent = next === "dark" ? "Light" : "dark";
});

loadNotes();
renderAllNotes();
renderSavedNotes();