const $ = (id) => document.getElementById(id);
let fileObj = null,
  videoUrl = null,
  videoDuration = 0,
  generated = [];
const navs = [...document.querySelectorAll(".nav")];
function view(v) {
  navs.forEach((n) => n.classList.toggle("active", n.dataset.view === v));
  document
    .querySelectorAll(".view")
    .forEach((x) => x.classList.remove("visible"));
  $(v + "View").classList.add("visible");
  $("heading").textContent =
    v === "create"
      ? "Create clips"
      : v === "projects"
      ? "My projects"
      : "How it works";
}
navs.forEach((n) => n.addEventListener("click", () => view(n.dataset.view)));
document
  .querySelectorAll("[data-goto]")
  .forEach((b) => b.addEventListener("click", () => view(b.dataset.goto)));
$("drop").addEventListener("click", (e) => {
  if (e.target.tagName !== "INPUT") $("file").click();
});
$("drop").addEventListener("dragover", (e) => {
  e.preventDefault();
  $("drop").style.borderColor = "#087a55";
});
$("drop").addEventListener(
  "dragleave",
  () => ($("drop").style.borderColor = "")
);
$("drop").addEventListener("drop", (e) => {
  e.preventDefault();
  $("drop").style.borderColor = "";
  if (e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]);
});
$("file").addEventListener("change", (e) => loadFile(e.target.files[0]));
function loadFile(f) {
  if (!f || !f.type.startsWith("video/")) {
    alert("Please choose a supported video file.");
    return;
  }
  fileObj = f;
  if (videoUrl) URL.revokeObjectURL(videoUrl);
  videoUrl = URL.createObjectURL(f);
  const v = $("preview");
  v.src = videoUrl;
  $("drop").hidden = true;
  $("source").hidden = false;
  $("filename").textContent = f.name;
  $("metadata").textContent =
    (f.size / 1048576).toFixed(1) + " MB · Reading duration…";
  $("generate").disabled = true;
  v.onloadedmetadata = () => {
    videoDuration = v.duration;
    $("metadata").textContent =
      formatTime(videoDuration) +
      " · " +
      v.videoWidth +
      " × " +
      v.videoHeight +
      " · " +
      (f.size / 1048576).toFixed(1) +
      " MB";
    $("generate").disabled = !(
      videoDuration > 1 && Number.isFinite(videoDuration)
    );
  };
}
function formatTime(s) {
  if (!Number.isFinite(s)) return "—";
  let m = Math.floor(s / 60),
    sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, "0")}`;
}
$("remove").addEventListener("click", () => {
  if (videoUrl) URL.revokeObjectURL(videoUrl);
  videoUrl = null;
  fileObj = null;
  videoDuration = 0;
  $("preview").removeAttribute("src");
  $("source").hidden = true;
  $("drop").hidden = false;
  $("generate").disabled = true;
  $("results").hidden = true;
  generated = [];
});
$("ratio").addEventListener("change", () => {
  let r = $("ratio").value;
  $("previewRatio").textContent =
    r === "9:16"
      ? "Vertical video"
      : r === "1:1"
      ? "Square video"
      : "Landscape video";
  $("previewDesc").textContent =
    r === "9:16"
      ? "Reels, Shorts, TikTok and Stories"
      : r === "1:1"
      ? "Square social posts"
      : "YouTube and landscape feeds";
  document.querySelector(".ratioinner span").textContent = r;
});
function waitEvent(el, event) {
  return new Promise((resolve, reject) => {
    const ok = () => {
        clean();
        resolve();
      },
      bad = () => {
        clean();
        reject(new Error("Media playback failed."));
      },
      clean = () => {
        el.removeEventListener(event, ok);
        el.removeEventListener("error", bad);
      };
    el.addEventListener(event, ok, { once: true });
    el.addEventListener("error", bad, { once: true });
  });
}
function seek(v, t) {
  return new Promise((resolve, reject) => {
    if (Math.abs(v.currentTime - t) < 0.08) return resolve();
    const done = () => {
      v.removeEventListener("seeked", done);
      resolve();
    };
    v.addEventListener("seeked", done, { once: true });
    v.currentTime = t;
    setTimeout(() => {
      v.removeEventListener("seeked", done);
      resolve();
    }, 4000);
  });
}
function mimeType() {
  const options = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  return (
    options.find(
      (x) => window.MediaRecorder && MediaRecorder.isTypeSupported(x)
    ) || ""
  );
}
function canvasDraw(ctx, v, w, h, mode) {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  let sw = v.videoWidth,
    sh = v.videoHeight;
  if (!sw || !sh) return;
  let scale =
    mode === "fit" ? Math.min(w / sw, h / sh) : Math.max(w / sw, h / sh);
  let dw = sw * scale,
    dh = sh * scale;
  ctx.drawImage(v, (w - dw) / 2, (h - dh) / 2, dw, dh);
}
async function makeClip(start, end, index, total, canvas, ctx, v, streamMime) {
  const ratio = $("ratio").value;
  let w = ratio === "9:16" ? 720 : ratio === "1:1" ? 720 : 1280,
    h = ratio === "9:16" ? 1280 : ratio === "1:1" ? 720 : 720;
  canvas.width = w;
  canvas.height = h;
  await seek(v, start);
  await v.play().catch(() => {});
  const canvasStream = canvas.captureStream(30);
  let tracks = [...canvasStream.getVideoTracks()];
  let audioStream = null;
  try {
    if (v.captureStream) audioStream = v.captureStream();
    else if (v.mozCaptureStream) audioStream = v.mozCaptureStream();
  } catch (e) {}
  if (audioStream) tracks.push(...audioStream.getAudioTracks());
  const combined = new MediaStream(tracks);
  let chunks = [];
  let recorder = new MediaRecorder(
    combined,
    streamMime ? { mimeType: streamMime } : undefined
  );
  const draw = () => {
    canvasDraw(ctx, v, w, h, $("framing").value);
    if (recorder.state === "recording") requestAnimationFrame(draw);
  };
  const stopped = new Promise((resolve, reject) => {
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size) chunks.push(e.data);
    };
    recorder.onerror = () =>
      reject(new Error("Recording failed in this browser."));
    recorder.onstop = () => resolve();
  });
  recorder.start(500);
  draw();
  const targetDuration = end - start;
  await new Promise((resolve) => {
    let check = () => {
      if (v.currentTime >= end || v.ended || recorder.state !== "recording")
        return resolve();
      setTimeout(check, 100);
    };
    check();
  });
  recorder.stop();
  await stopped;
  canvasStream.getTracks().forEach((t) => t.stop());
  if (audioStream) audioStream.getTracks().forEach((t) => t.stop());
  if (!chunks.length)
    throw new Error(
      "No video data was recorded. Try a shorter source video or another browser."
    );
  return new Blob(chunks, { type: recorder.mimeType || "video/webm" });
}
async function generate() {
  if (!fileObj || !videoDuration) return;
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
    alert(
      "This browser does not support in-browser video export. Try a recent Chrome browser."
    );
    return;
  }
  const mime = mimeType();
  if (!mime) {
    alert("This browser does not support WebM recording.");
    return;
  }
  $("generate").disabled = true;
  $("results").hidden = false;
  $("clipList").innerHTML = "";
  generated = [];
  const length = Number($("clipLength").value),
    max = Number($("maxClips").value),
    count = Math.min(max, Math.ceil(videoDuration / length));
  $("resultSummary").textContent = `Preparing ${count} clip${ count === 1 ? "" : "s" } · ${$("ratio").value} · WebM`;
  const status = document.createElement("div");
  status.className = "status";
  status.textContent = "Preparing video processor…";
  $("clipList").appendChild(status);
  const bar = document.createElement("div");
  bar.className = "progress";
  bar.innerHTML = "<i></i>";
  $("clipList").appendChild(bar);
  const v = document.createElement("video");
  v.src = videoUrl;
  v.muted = false;
  v.playsInline = true;
  v.preload = "auto";
  v.style.display = "none";
  document.body.appendChild(v);
  try {
    await new Promise((resolve, reject) => {
      v.onloadedmetadata = resolve;
      v.onerror = () => reject(new Error("Could not load source video."));
    });
    const canvas = document.createElement("canvas"),
      ctx = canvas.getContext("2d");
    for (let i = 0; i < count; i++) {
      const start = i * length,
        end = Math.min((i + 1) * length, videoDuration);
      status.textContent = `Creating clip ${i + 1} of ${count} · ${formatTime( start )}–${formatTime(end)}`;
      const blob = await makeClip(start, end, i, count, canvas, ctx, v, mime);
      const url = URL.createObjectURL(blob),
        item = {
          name: `clipora-clip-${String(i + 1).padStart(2, "0")}.webm`,
          blob,
          url,
          start,
          end,
        };
      generated.push(item);
      const card = document.createElement("div");
      card.className = "clip";
      const vid = document.createElement("video");
      vid.src = url;
      vid.controls = true;
      vid.playsInline = true;
      const info = document.createElement("div");
      info.className = "clipinfo";
      const title = document.createElement("b");
      title.textContent = `Clip ${i + 1}`;
      const meta = document.createElement("small");
      meta.textContent = `${formatTime(start)} – ${formatTime(end)} · ${( blob.size / 1048576 ).toFixed(1)} MB`;
      const dl = document.createElement("button");
      dl.className = "secondary";
      dl.textContent = "Download clip";
      dl.onclick = () => downloadBlob(blob, item.name);
      info.append(title, meta, dl);
      card.append(vid, info);
      $("clipList").insertBefore(card, status);
      bar.firstElementChild.style.width = ((i + 1) / count) * 100 + "%";
    }
    status.textContent = `Complete · ${generated.length} clips ready to download.`;
    $("downloadAll").disabled = false;
    $(
      "resultSummary"
    ).textContent = `${generated.length} clips generated · Review and download your clips.`;
  } catch (err) {
    status.textContent = "Could not finish: " + err.message;
    alert(
      "Video export stopped: " +
        err.message +
        "\\nTry a shorter video or a recent Chrome browser."
    );
  } finally {
    v.pause();
    v.remove();
    $("generate").disabled = false;
  }
}
function downloadBlob(blob, name) {
  const a = document.createElement("a"),
    u = URL.createObjectURL(blob);
  a.href = u;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 30000);
}
$("generate").addEventListener("click", generate);
$("downloadAll").addEventListener("click", async () => {
  if (!generated.length) return;
  if (!window.JSZip) {
    alert("ZIP library could not load. Download clips individually.");
    return;
  }
  const b = $("downloadAll");
  b.disabled = true;
  b.textContent = "Preparing ZIP…";
  try {
    const zip = new JSZip();
    generated.forEach((x) => zip.file(x.name, x.blob));
    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(blob, "clipora-export.zip");
  } catch (e) {
    alert("Could not create ZIP. Download clips individually.");
  } finally {
    b.disabled = false;
    b.textContent = "Download all (.ZIP)";
  }
});
window.addEventListener("beforeunload", () => {
  if (videoUrl) URL.revokeObjectURL(videoUrl);
  generated.forEach((x) => URL.revokeObjectURL(x.url));
});
