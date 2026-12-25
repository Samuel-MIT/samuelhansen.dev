// static/js/hitch/controls/cropper.js
//
// ONE JOB: let the admin frame a photo, and turn the framed part into
// a 600x720 JPEG.
//
// The hard work is done by Cropper.js, a library loaded from a CDN in
// layouts/_partials/extend_head.html. It is an old-style script, so
// instead of importing it we use the global name "Cropper" it creates.
//
// The crop box has the card's shape (10 wide : 12 tall) and fills the
// frame; you drag the photo around under it and zoom in or out.
//
// This is a class, the same idea as a Python class:
//   const photoCropper = new PhotoCropper(img)   # PhotoCropper(img)
//   photoCropper.load(file)

// 600 x 720 pixels = 10:12, the same shape as a card.
const OUTPUT_WIDTH = 600;
const OUTPUT_HEIGHT = 720;
const JPEG_QUALITY = 0.85; // 0-1; 0.85 looks good and stays small

export class PhotoCropper {
  // Python: def __init__(self, img_element)
  constructor(imgElement) {
    this.img = imgElement;
    this.cropper = null;   // the Cropper.js object, once a photo is loaded
    this.objectUrl = null; // a temporary URL pointing at the chosen file
  }

  // file: what the user picked or dropped (a File object).
  // The img must already be visible on screen: Cropper.js measures it.
  load(file) {
    this.clear();
    this.objectUrl = URL.createObjectURL(file);
    this.img.src = this.objectUrl;

    this.cropper = new Cropper(this.img, {
      aspectRatio: OUTPUT_WIDTH / OUTPUT_HEIGHT, // 10:12, the card shape
      viewMode: 1,               // photo must cover the crop box
      dragMode: "move",          // dragging moves the photo
      autoCropArea: 1,           // crop box as big as it can be
      cropBoxMovable: false,
      cropBoxResizable: false,
      toggleDragModeOnDblclick: false,
      background: false,
    });
  }

  hasPhoto() {
    return this.cropper !== null;
  }

  zoom(step) {
    if (this.cropper) this.cropper.zoom(step); // e.g. 0.1 or -0.1
  }

  reset() {
    if (this.cropper) this.cropper.reset();
  }

  // The framed part as base64 JPEG text, without the
  // "data:image/jpeg;base64," prefix (the server wants plain base64).
  toBase64Jpeg() {
    const canvas = this.cropper.getCroppedCanvas({
      width: OUTPUT_WIDTH,
      height: OUTPUT_HEIGHT,
      fillColor: "#fff",          // JPEG has no transparency
      imageSmoothingQuality: "high",
    });
    const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
    return dataUrl.split(",")[1];
  }

  // Throw away the current photo and free its memory.
  clear() {
    if (this.cropper) this.cropper.destroy();
    this.cropper = null;
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = null;
    this.img.removeAttribute("src");
  }
}
