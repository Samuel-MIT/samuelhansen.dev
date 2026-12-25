// static/js/hitch/controls/popup.js
//
// ONE JOB: the "add a wedding" popup.
//
// Uses the browser's built-in <dialog> element: showModal() opens it
// on top of the page and dims everything behind it; Esc closes it.
//
// openPopup({ names, onSave })
//   names:  the friends who are NOT married yet (for the dropdown)
//   onSave: an async function main.js gives us; it sends the wedding
//           to the server. If it throws, the popup stays open and
//           shows the error so nothing typed is lost.

import { el, button } from "../dom.js";
import { PhotoCropper } from "./cropper.js";

export function openPopup({ names, onSave }) {
  const dialog = el("dialog", "hc-popup");
  const form = el("form");
  dialog.append(form);

  // ---- Friend (dropdown) ----
  const friend = el("select");
  friend.required = true;
  const placeholder = el("option", "", "Choose a friend…");
  placeholder.value = "";
  friend.append(placeholder);
  for (const name of names) {
    const option = el("option", "", name);
    option.value = name;
    friend.append(option);
  }

  // ---- Spouse and date ----
  const spouse = el("input");
  spouse.required = true;
  spouse.maxLength = 100;
  spouse.placeholder = "Spouse's name";

  const date = el("input");
  date.type = "date"; // the browser shows a date picker; value is YYYY-MM-DD
  date.required = true;

  // ---- Photo: drop zone, then the crop area ----
  const fileInput = el("input");
  fileInput.type = "file";
  fileInput.accept = "image/*";
  // A <label> around a hidden file input: clicking anywhere on the
  // label opens the file chooser.
  const dropZone = el("label", "hc-drop", "Drop a photo here, or click to choose one");
  dropZone.append(fileInput);

  const cropArea = el("div", "hc-crop-area");
  const cropImg = el("img");
  cropImg.alt = "";
  cropArea.append(cropImg);
  const cropControls = el("div", "hc-crop-controls");
  const cropper = new PhotoCropper(cropImg);

  cropControls.append(
    button("−", "hc-button", () => cropper.zoom(-0.1)),
    button("+", "hc-button", () => cropper.zoom(0.1)),
    button("Reset", "hc-button", () => cropper.reset()),
    button("Remove photo", "hc-button", () => showPhoto(null))
  );

  // Switch between "drop zone" and "crop area" views.
  function showPhoto(file) {
    error.textContent = "";
    if (file && !file.type.startsWith("image/")) {
      error.textContent = "That file is not an image.";
      return;
    }
    cropArea.hidden = cropControls.hidden = !file;
    dropZone.hidden = Boolean(file);
    if (file) {
      cropper.load(file); // after un-hiding, so Cropper.js can measure
    } else {
      cropper.clear();
      fileInput.value = "";
    }
  }

  // Some photo types (for example iPhone HEIC in Chrome) can't be
  // opened by every browser.
  cropImg.addEventListener("error", () => {
    if (!cropImg.getAttribute("src")) return;
    showPhoto(null);
    error.textContent = "This browser can't open that photo. Try a JPEG or PNG.";
  });

  fileInput.addEventListener("change", () => showPhoto(fileInput.files[0] || null));

  // Drag and drop. preventDefault() stops the browser from simply
  // opening the dropped file in the tab.
  dropZone.addEventListener("dragover", (event) => {
    event.preventDefault();
    dropZone.classList.add("hc-dragging");
  });
  dropZone.addEventListener("dragleave", () => dropZone.classList.remove("hc-dragging"));
  dropZone.addEventListener("drop", (event) => {
    event.preventDefault();
    dropZone.classList.remove("hc-dragging");
    showPhoto(event.dataTransfer.files[0] || null);
  });

  // ---- Errors and buttons ----
  const error = el("p", "hc-popup-error");
  const save = el("button", "hc-button hc-button-main", "Save");
  save.type = "submit";
  const buttons = el("div", "hc-popup-buttons");
  buttons.append(button("Cancel", "hc-button", () => dialog.close()), save);

  // ---- Put it all together ----
  form.append(
    el("h3", "", "Add a wedding"),
    field("Friend", friend),
    field("Married to", spouse),
    field("Wedding date", date),
    field("Couple photo (optional)", dropZone, cropArea, cropControls),
    error,
    buttons
  );
  cropArea.hidden = cropControls.hidden = true;

  // ---- Saving ----
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    save.disabled = true;
    save.textContent = "Saving…";
    error.textContent = "";

    try {
      await onSave({
        friend_name: friend.value,
        spouse_name: spouse.value.trim(),
        wedding_date: date.value,
        photo_base64: cropper.hasPhoto() ? cropper.toBase64Jpeg() : null,
      });
      dialog.close();
    } catch (problem) {
      error.textContent = problem.message;
      save.disabled = false;
      save.textContent = "Save";
    }
  });

  // However it closes (Save, Cancel, Esc), clean up and remove it.
  dialog.addEventListener("close", () => {
    cropper.clear();
    dialog.remove();
  });

  document.body.append(dialog);
  dialog.showModal();
}

// A label above one or more inputs.
function field(labelText, ...inputs) {
  const wrapper = el("div", "hc-field");
  wrapper.append(el("span", "", labelText), ...inputs);
  return wrapper;
}
