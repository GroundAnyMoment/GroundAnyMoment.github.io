const examples = {
  omtg: {
    duration: 165.8,
    truth: [[5, 23], [155, 162]],
    // Prediction positions are read from the paper's qualitative figure.
    spans: [[5.3, 23.4], [154.2, 161.5]],
    score: "2 matches · 94.3% IoU",
  },
  coin: {
    duration: 175.1,
    truth: [[68, 92]],
    spans: [[67.8, 91.8]],
    score: "1 match · 98.0% IoU",
  },
};

const videos = document.querySelectorAll(".demo-case video");

function renderIntervals(track, intervals, duration) {
  const markers = intervals.map(([start, end]) => {
    const marker = document.createElement("span");
    marker.className = "interval";
    marker.style.left = `${100 * start / duration}%`;
    marker.style.width = `${100 * (end - start) / duration}%`;
    return marker;
  });
  track.replaceChildren(...markers);
}

document.querySelectorAll("[data-demo]").forEach(demo => {
  const { duration, truth, spans, score } = examples[demo.dataset.demo];
  const video = demo.querySelector("video");
  const run = demo.querySelector(".run-query");
  const status = demo.querySelector(".demo-score");
  const timeline = demo.querySelector(".timeline");
  const prediction = demo.querySelector(".predicted");
  const matches = demo.querySelector(".demo-matches");
  let clip;

  renderIntervals(demo.querySelector(".truth"), truth, duration);

  const buttons = spans.map((span, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "match-button";
    button.textContent = `Match ${index + 1}`;
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => jumpToMatch(index));
    return button;
  });

  function jumpToMatch(index) {
    clip = spans[index];
    buttons.forEach((button, position) => {
      button.setAttribute("aria-pressed", String(position === index));
    });
    for (const [position, marker] of Array.from(prediction.children).entries()) {
      marker.classList.toggle("active", position === index);
    }
    status.textContent = score;
    video.controls = true;
    video.currentTime = clip[0];
    updatePlayhead(clip[0]);
    video.play().catch(error => {
      if (error.name !== "AbortError") {
        status.textContent = "Match selected. Use the video controls to play.";
      }
    });
  }

  function updatePlayhead(time) {
    timeline.style.setProperty("--cursor", `${100 * Math.min(time, duration) / duration}%`);
  }

  run.addEventListener("click", () => {
    if (!matches.hasChildNodes()) {
      renderIntervals(prediction, spans, duration);
      matches.replaceChildren(...buttons);
      timeline.setAttribute("aria-label", "Ground-truth and GAM prediction timelines");
    }
    jumpToMatch(0);
  });

  video.addEventListener("play", () => {
    for (const other of videos) {
      if (other !== video) other.pause();
    }
  });

  video.addEventListener("seeking", () => {
    if (clip && (video.currentTime < clip[0] || video.currentTime > clip[1])) {
      clip = undefined;
    }
  });

  video.addEventListener("timeupdate", () => {
    if (clip && !video.seeking && video.currentTime >= clip[1]) {
      const end = clip[1];
      clip = undefined;
      video.pause();
      video.currentTime = end;
    }
    updatePlayhead(video.currentTime);
  });
});

const charts = {
  "model-size": {
    asset: "model-size-performance",
    label: "model-size",
    alt: "Two plots compare mean mIoU and R1 at IoU 0.5 against billions of model parameters.",
  },
  flops: {
    asset: "flops-performance",
    label: "inference FLOPs",
    alt: "Two plots compare mean mIoU and R1 at IoU 0.5 against inference TFLOPs per query.",
  },
};

const chartButtons = document.querySelectorAll("[data-chart]");
const chartLink = document.querySelector("#chart-link");
const chartPreview = document.querySelector("#chart-preview");
const chartImage = document.querySelector("#result-chart");
let chartVisible = false;
let chartRevision = 0;
let pdfModule;

async function renderChartPdf() {
  const revision = ++chartRevision;
  const url = chartLink.href;
  const alt = chartImage.alt;
  let loadingTask;

  try {
    pdfModule ??= import("./assets/pdfjs/pdf.min.js");
    const pdfjs = await pdfModule;
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("assets/pdfjs/pdf.worker.min.js", document.baseURI).href;
    loadingTask = pdfjs.getDocument({ url, useWasm: false });
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 4 });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", alt);
    await page.render({ canvas, viewport }).promise;
    if (revision === chartRevision) chartPreview.replaceChildren(canvas);
  } catch {
    // The image and original PDF link remain available if the viewer fails.
  } finally {
    if (loadingTask) await loadingTask.destroy();
  }
}

if (location.protocol !== "file:") {
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      observer.disconnect();
      chartVisible = true;
      renderChartPdf();
    }
  }, { rootMargin: "200px" });
  observer.observe(chartPreview);
}

chartButtons.forEach(button => {
  button.addEventListener("click", () => {
    if (button.getAttribute("aria-pressed") === "true") return;
    const chart = charts[button.dataset.chart];
    const base = `assets/${chart.asset}`;
    chartImage.src = `${base}.webp`;
    chartImage.alt = chart.alt;
    chartLink.href = `${base}.pdf`;
    chartLink.setAttribute("aria-label", `Open the ${chart.label} chart PDF`);
    chartPreview.replaceChildren(chartImage);
    chartButtons.forEach(option => {
      option.setAttribute("aria-pressed", String(option === button));
    });
    if (chartVisible) renderChartPdf();
  });
});
