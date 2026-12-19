document.addEventListener("DOMContentLoaded", function () {
  var btn = document.querySelector("button.popup-close");
  if (!btn) return;
  btn.textContent = "\u00d7";
  btn.style.color = "#2b2722";
  btn.style.fontWeight = "bold";
  btn.style.fontSize = "1.6rem";
  btn.style.background = "rgba(239,227,196,.9)";
});