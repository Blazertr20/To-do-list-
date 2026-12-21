const darkBtn = document.getElementById("dark-mode-btn");
const savedTheme  = localStorage.getItem("theme") || "light";
document.body.dataset.theme = savedTheme;
darkBtn.textContent = savedTheme === "dark" ? "light" : "dark";

darkBtn.addEventListener("click", () => {
    const next = document.body.dataset.theme === "dark" ? "light" : "dark";
    document.body.dataset.theme = next;
    localStorage.setItem("theme", next);
    darkBtn.textContent = next === "dark" ? "light" : "dark"
});