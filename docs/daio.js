(() => {
  "use strict";
  const file = document.querySelector(".daio-file");
  if (!file) return;
  function reveal() {
    if (location.hash !== "#" + file.id) return;
    file.open = true;
    requestAnimationFrame(() => file.scrollIntoView({block:"start",behavior:"instant"}));
  }
  reveal();
  addEventListener("hashchange", reveal);
  for (const button of file.querySelectorAll(".daio-scale")) {
    const scroll = button.parentElement;
    const sheet = button.closest("details");
    const img = button.querySelector("img");
    const caption = sheet.querySelector(".daio-caption span");
    button.addEventListener("click", event => {
      const expanded = button.getAttribute("aria-pressed") !== "true";
      const rect = img.getBoundingClientRect();
      const frame = scroll.getBoundingClientRect();
      const cx = event.detail ? event.clientX - rect.left : rect.width / 2;
      const cy = event.detail ? event.clientY - rect.top : rect.height / 2;
      const width = Math.max(frame.width * 1.65, Math.min(Number(img.getAttribute("width")), 1840));
      button.style.setProperty("--sheet-width", width + "px");
      button.setAttribute("aria-pressed", String(expanded));
      button.setAttribute("aria-label", (expanded ? "缩小" : "放大") + img.alt);
      caption.textContent = expanded ? "滑动看细节，再点缩小" : "点原件放大";
      if (expanded && rect.width && rect.height) {
        scroll.scrollLeft = cx * width / rect.width - scroll.clientWidth / 2;
        scroll.scrollTop = cy * img.clientHeight / rect.height - scroll.clientHeight / 2;
      } else {
        scroll.scrollLeft = scroll.scrollTop = 0;
      }
    });
  }
})();
