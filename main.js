let pdfModule;

async function renderChartPdf(figure) {
  const url = new URL(figure.dataset.pdfFigure, document.baseURI).href;
  const preview = figure.querySelector(".chart-preview");
  const image = preview.querySelector("img");
  let loadingTask;

  try {
    pdfModule ??= import("./assets/pdfjs/pdf.min.js").then(pdfjs => {
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("assets/pdfjs/pdf.worker.min.js", document.baseURI).href;
      return pdfjs;
    });
    const pdfjs = await pdfModule;
    loadingTask = pdfjs.getDocument({ url, useWasm: false });
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 4 });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", image.alt);
    await page.render({ canvas, viewport }).promise;
    preview.replaceChildren(canvas);
  } catch {
    // The image and original PDF link remain available if the viewer fails.
  } finally {
    if (loadingTask) await loadingTask.destroy();
  }
}

if (location.protocol !== "file:") {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      renderChartPdf(entry.target);
    }
  }, { rootMargin: "200px" });

  document.querySelectorAll("[data-pdf-figure]").forEach(figure => observer.observe(figure));
}

const benchmarkTable = document.querySelector("#benchmark-table");
const benchmarkScrollbar = document.querySelector("#benchmark-scrollbar");

if (benchmarkTable && benchmarkScrollbar) {
  const syncScrollPosition = () => {
    benchmarkScrollbar.value = Math.round(benchmarkTable.scrollLeft);
  };

  benchmarkScrollbar.addEventListener("input", () => {
    benchmarkTable.scrollLeft = benchmarkScrollbar.valueAsNumber;
  });
  benchmarkTable.addEventListener("scroll", syncScrollPosition, { passive: true });

  new ResizeObserver(() => {
    const scrollDistance = benchmarkTable.scrollWidth - benchmarkTable.clientWidth;
    benchmarkScrollbar.max = scrollDistance;
    benchmarkScrollbar.hidden = scrollDistance <= 0;
    syncScrollPosition();
  }).observe(benchmarkTable);
}
