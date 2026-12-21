
const inputBox = document.getElementById("input-box");
const listContainer = document.getElementById("list-container");

function addTask() {
  if (inputBox.value.trim() === '') {
    alert("Let's get productive! Go ahead and write something!!");
    return;
  }
  
  let li = document.createElement("li");
  
  // Please don't delete the checked or task
  let textSpan = document.createElement("span");
  textSpan.textContent = inputBox.value.trim();
  const dueInput = document.getElementById("due-date");
  if (dueInput && dueInput.value) {
    textSpan.textContent += ` (due ${dueInput.value})`;
    li.dataset.due = dueInput.value;
  }
  li.appendChild(textSpan);
  
  let deleteBtn = document.createElement("span");
  deleteBtn.textContent = "\u00d7"; // The  x to remove stuff
  deleteBtn.className = "delete-btn"; 
  li.appendChild(deleteBtn);

  const priority = document.getElementById("priority-select").value;
  li.dataset.priority = priority;
  
  listContainer.appendChild(li);
  inputBox.value = "";
  saveData();
  highlightOverdue();
  applyFilter();
  makeDraggable(li);
}



listContainer.addEventListener("click", function (e) {
  if (e.target.tagName === "LI" || e.target.tagName === "SPAN" && !e.target.classList.contains("delete-btn")) {

    const li = e.target.closest("li");
    if (li) {
      li.classList.toggle("checked");
      saveData(); // SAVE IMMEDIATELY
    }
  } 
  //removes stuff
  else if (e.target.classList.contains("delete-btn")) {
    e.target.parentElement.remove();
    saveData();
  }
});

document.getElementById("reset-progress").addEventListener("click", () => {
  const checked = listContainer.querySelectorAll("li.checked");
  if (checked.length === 0) {
    alert("No completed tasks to reset");
    return;
  }
  if (!confirm(`Uncheck ${checked.length} completed task(s)?`)) return;
  checked.forEach(li => li.classList.remove("checked"));
  saveData();
  highlightOverdue();
  applyFilter();
});

function saveData() {
  localStorage.setItem("data", listContainer.innerHTML);
  updateStats();
}

function showTask() {
  const saved = localStorage.getItem("data");
  if (saved) {
    listContainer.innerHTML = saved;
   
    // after the items r checked , site deletes them. i just gave up on having the checked list items stay ,i don't know how to fix it, but i think this works
    // update it was 2 lines of code lmaoooooo
  }
  listContainer.querySelectorAll("li").forEach(makeDraggable);
  highlightOverdue();
  applyFilter();
}

 document.getElementById("export-btn").addEventListener("click", () => {
  const data = JSON.stringify({ tasks: listContainer.innerHTML}, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `todo-backup-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
 });

 document.getElementById("import-btn").addEventListener("click", () => {
  document.getElementById("import-input").click();
 });
 document.getElementById("import-input").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if(data.tasks) {
        listContainer.innerHTML = data.tasks;
        saveData();
        showTask();

      }
    } catch (err) {
      alert("Invalid file gng");
    }
    e.target.value = "";
  };
  reader.readAsText(file);
 });


const darkBtn = document.getElementById("dark-mode-btn");
const savedTheme = localStorage.getItem("theme") || "light";
document.body.dataset.theme = savedTheme;
darkBtn.textContent = savedTheme === "dark" ? "light" : "dark";

darkBtn.addEventListener("click", () => {
  const next = document.body.dataset.theme === "dark" ? "light" : "dark";
  document.body.dataset.theme = next;
  localStorage.setItem("theme", next);
  darkBtn.textContent = next === "dark" ? "light" : "dark"
});

function highlightOverdue() {
  const today = new Date().toISOString().slice(0,10);
  listContainer.querySelectorAll("li").forEach(li => {
    const due = li.dataset.due;
    li.classList.toggle("overdue", due && due <today && !li.classList.contains("checked"));

  });
}

//filterssss
let currentFilter = "all";

document.querySelectorAll(".filter-btn").forEach(btn =>{
  btn.addEventListener("click", () => {
    currentFilter = btn.dataset.filter;
    document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    applyFilter();
  });
});

function applyFilter() {
  const searchTerm = document.getElementById("search-input").value.trim().toLowerCase();
  const today = new Date().toISOString().slice(0,10);
   
  listContainer.querySelectorAll("li").forEach(li => {
    const isChecked = li.classList.contains("checked");
    const text = li.textContent.toLowerCase();
    const due = li.dataset.due;

    let show = true;

    if (currentFilter === "active" && isChecked) show = false;
    if (currentFilter === "completed" && !isChecked) show = false;
    if (currentFilter === "today" && (due !== today || isChecked)) show = false;
    if (searchTerm && !text.includes(searchTerm)) show = false;
    li.style.display = show ? "" : "none";
  });
}

const PRIORITY_RANK = { high: 0, normal: 1, low: 2};

function sortTasks(mode) {
  if (mode === "manual") return;
  const items = [...listContainer.querySelectorAll("li")];

  items.sort((a, b) => {
    if(mode === "due") {
      const da = a.dataset.due || "9999-12-31";
      const db = b.dataset.due || "9999-12-31";
      return da.localeCompare(db);
    }
    if (mode === "priority") {
      const pa = PRIORITY_RANK[a.dataset.priority] ?? 1;
      const pb = PRIORITY_RANK[b.dataset.priority] ?? 1;
      return pa-pb;
    }

    if (mode === "alpha") {
      return a.textContent.localeCompare(b.textContent, undefined, {sensitivity: "base"});

    }
    return 0;
  });

  items.forEach(li => listContainer.appendChild(li));
  saveData();
}

document.getElementById("sort-select").addEventListener("change", (e) => {
  sortTasks(e.target.value);
});

// clear completed
document.getElementById("clear-completed").addEventListener("click", () => {
  const checked = [...listContainer.querySelectorAll("li.checked")];
  if (checked.length === 0) {
    alert("Nothing completed to clear");
    return;
  }
  if (!confirm(`Delete ${checked.length} completed task(s)?`)) return;
  const backupHTML = listContainer.innerHTML;
  checked.forEach(li => li.remove());
  saveData();

  const toast = document.createElement("div");
  toast.className = "undo-toast";
  toast.textContent = `Cleared ${checked.length} tasks. `;
  const undoBtn = document.createElement("button");
  undoBtn.textContent = "Undo";
  undoBtn.onclick = () => {
    listContainer.innerHTML = backupHTML;
    saveData();
    toast.remove();

  };
  toast.appendChild(undoBtn);
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 5000);
});

inputBox.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addTask();
});

let dragItem = null;

function makeDraggable(li) {
  li.draggable = true;
  li.addEventListener("dragstart", () => dragItem =li);
  li.addEventListener("dragend", () => {dragItem = null; saveData(); });
  li.addEventListener("dragover", (e) => {
    e.preventDefault();
    if (!dragItem || dragItem === li) return;
    const rect = li.getBoundingClientRect();
    const mid = rect.top + rect.height /2;
    if (e.clientY < mid) {
      listContainer.insertBefore(dragItem, li);
    } else {
      listContainer.insertBefore(dragItem, li.nextSibling);
    }
  });
}

const searchInput = document.getElementById("search-input");
searchInput.addEventListener("input", () => applyFilter());

listContainer.addEventListener("dblclick", (e) => {
  if(e.target.classList.contains("delete-btn")) return;
  const li = e.target.closest("li");
  if(!li) return;

  const textSpan = [...li.querySelectorAll("span:not(.delete-btn")]
  .find(s => !s.classList.contains("priority-dot"));
  if(!li) return;

  const originalText = textSpan.textContent;
  const originalDue = li.dataset.due || "";
  const originalPriority = li.dataset.priority || "normal";

  const editRow = document.createElement("div");
  editRow.className = "edit-row";
  const textInput = document.createElement("input");
  textInput.type = "text";
  textInput.value = originalText;
  textInput.className = "edit-input";

  const dateInput = document.createElement("input");
  dateInput.type = "date";
  dateInput.value = originalDue;
  dateInput.className = "edit-date";

  const prioSelect = document.createElement("select");
  prioSelect.className = "edit-priority";
  ["normal", "high", "low"].forEach(p => {
    const opt = document.createElement("option");
    opt.value = p;
    opt.textContent = p[0].toUpperCase() + p.slice(1);
    if (p === originalPriority) opt.selected = true;
    prioSelect.appendChild(opt);
  });

  editRow.appendChild(textInput);
  editRow.appendChild(dateInput);
  editRow.appendChild(prioSelect);
  textSpan.style.display  = "none";
  li.insertBefore(editRow, textSpan);
  textInput.focus();
  textInput.select();

  const finish = () => {
    const newText = textInput.value.trim() || originalText;
    const newDue = dateInput.value;
    const newPriority =  prioSelect.value;
    textSpan.textContent = newText;
    if(newDue) {
      textSpan.textContent += ` (due ${newDue})`;
      li.dataset.due = newDue;
  
    } else {
      delete li.dataset.due;
    }
    li.dataset.priority = newPriority;
    textSpan.style.display = "";
    editRow.remove();
    saveData();
    highlightOverdue();
  };

  const cancel = () => {
    textSpan.style.display = "";
    editRow.remove();
  };

  textInput.addEventListener("blur", () => setTimeout(finish, 100));
  textInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") textInput.blur();
    if (e.key === "Escape") cancel();
  });

});

document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    inputBox.focus();
    e.preventDefault();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    const search = document.getElementById("search-input");
    if (search) { search.focus(); e.preventDefault(); }
    return;
  }

  if (e.key === "Escape") {
    if(document.activeElement === searchInput) {
      searchInput.value = "";
      applyFilter();

    } else if (document.activeElement === inputBox) {
      inputBox.value = "";
    }
    return;
  }

  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "d") {
    e.preventDefault();
    darkBtn.click();
    return;
  }
});

(function cleanupOldCompleted(){
  const lastVisit = localStorage.getItem("todoLastVisit");
  const today = new Date().toISOString().slice(0, 10);
  if (lastVisit && lastVisit !== today) {
    listContainer.querySelectorAll("li.checked").forEach(li => li.remove());
    saveData();
  }
  localStorage.setItem("todoLastVisit", today);
})();

function updateStats() {
  const total = listContainer.querySelectorAll("li").length;
  const done = listContainer.querySelectorAll("li.checked").length;
  const left = total - done;

  document.getElementById("task-stats").textContent = 
  `${total} total . ${done} done . ${left} left`;

  const pct = total === 0 ? 0 : (done/total) * 100;
  document.getElementById("progress-bar").style.width = pct + "%";

  const empty = document.getElementById("empty-state");
  if(empty) {
    if (total === 0) {
      empty.textContent = "No tasks yet , u can do this  :))))";
      empty.classList.add("visible");

    } else if (left === 0) {
      empty.textContent = "All done, take a break twin";
      empty.classList.add("visible");
    } else {
    empty.classList.remove("visible");
    }
  }
}

showTask();
highlightOverdue();
applyFilter();
updateStats();

// T_T
// removed the error thing cux i'm not putting grammer checking or spell check on this anymore

