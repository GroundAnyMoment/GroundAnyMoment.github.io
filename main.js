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
