(function() {
  const frame = document.querySelector(".img");
  const image = frame.querySelector("img");
  const edit = document.getElementById("edit-photo");
  const controls = document.getElementById("photo-controls");
  const zoom = document.getElementById("photo-zoom");
  const status = document.querySelector(".photo-tools small");
  const key = "heart-photo:" + image.getAttribute("src");
  const defaults = { x: 0, y: 0, zoom: 1 };
  let saved = defaults;
  let drag;

  try {
    const stored = JSON.parse(localStorage.getItem(key));
    if (stored && [stored.x, stored.y, stored.zoom].every(Number.isFinite)) {
      saved = stored;
    }
  } catch {
    // Private browsing may disable local storage.
  }
  let crop = { ...saved };

  function renderCrop() {
    if (!image.naturalWidth) return;
    const ratio = image.naturalWidth / image.naturalHeight;
    crop.zoom = Math.max(1, Math.min(3, crop.zoom));
    const width = Math.max(1, ratio) * crop.zoom;
    const height = Math.max(1, 1 / ratio) * crop.zoom;
    // Keep the photo over the heart outline, including its rounded lobes.
    const limitX = width / 2 - 0.49;
    const limitY = height / 2 - 0.49;
    crop.x = Math.max(-limitX, Math.min(limitX, crop.x));
    crop.y = Math.max(0.42 - height / 2, Math.min(limitY, crop.y));
    image.style.width = width * 100 + "%";
    image.style.height = height * 100 + "%";
    image.style.transform = "translate(" + ((0.5 + crop.x) / width - 0.5) * 100 +
      "%," + ((0.5 + crop.y) / height - 0.5) * 100 + "%)";
    zoom.value = crop.zoom;
  }
  image.addEventListener("load", renderCrop);
  renderCrop();

  function setEditing(active) {
    drag = null;
    frame.classList.toggle("editing", active);
    controls.hidden = !active;
    edit.hidden = active;
    crop = { ...saved };
    renderCrop();
    if (active) frame.focus();
    else edit.focus();
  }

  edit.onclick = () => {
    status.textContent = "Kéo ảnh hoặc dùng phím mũi tên để căn chỉnh";
    setEditing(true);
  };
  zoom.oninput = () => {
    const factor = Number(zoom.value) / crop.zoom;
    crop.x *= factor;
    crop.y *= factor;
    crop.zoom = Number(zoom.value);
    renderCrop();
  };
  frame.onpointerdown = event => {
    if (controls.hidden || !event.isPrimary || event.button !== 0) return;
    frame.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY,
      size: frame.getBoundingClientRect().width };
  };
  frame.onpointermove = event => {
    if (!drag || drag.id !== event.pointerId) return;
    crop.x += (event.clientX - drag.x) / drag.size;
    crop.y += (event.clientY - drag.y) / drag.size;
    drag.x = event.clientX;
    drag.y = event.clientY;
    renderCrop();
  };
  frame.onlostpointercapture = () => { drag = null; };
  frame.onkeydown = event => {
    if (controls.hidden || !event.key.startsWith("Arrow")) return;
    event.preventDefault();
    if (event.key === "ArrowLeft") crop.x -= 0.01;
    if (event.key === "ArrowRight") crop.x += 0.01;
    if (event.key === "ArrowUp") crop.y -= 0.01;
    if (event.key === "ArrowDown") crop.y += 0.01;
    renderCrop();
  };
  document.getElementById("reset-photo").onclick = () => {
    crop = { ...defaults };
    renderCrop();
  };
  document.getElementById("cancel-photo").onclick = () => {
    status.textContent = "";
    setEditing(false);
  };
  document.getElementById("save-photo").onclick = () => {
    saved = { ...crop };
    status.textContent = "";
    try {
      localStorage.setItem(key, JSON.stringify(saved));
    } catch {
      status.textContent = "Chỉ áp dụng đến khi tải lại trang.";
    }
    setEditing(false);
  };
})();
