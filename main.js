const examples = {
  omtg: {
    dataset: "OMTG-Bench",
    scene: "OMTG-Bench video frame",
    query: "Again in the studio, the man and the woman are talking.",
    duration: 165.8,
    times: [7, 20, 80, 157, 161],
    iou: "94.3",
    // The track positions are read from the paper's qualitative comparison.
    truth: [[3.1, 14.1], [93.2, 97.8]],
    prediction: [[3.2, 14.1], [93, 97.4]],
    summary: "Ground truth and GAM prediction both mark two studio conversation intervals.",
  },
  coin: {
    dataset: "COIN",
    scene: "Faucet installation",
    query: "install the new faucet",
    duration: 175.1,
    times: [70.3, 80, 89.9, 116, 138],
    iou: "98.0",
    truth: [[38.7, 52.7]],
    prediction: [[38.7, 52.4]],
    summary: "GAM predicts one interval that almost completely overlaps the annotated faucet installation.",
  },
};

const activeFrame = document.querySelector("#active-frame");
const filmstrip = document.querySelector("#filmstrip");
const timeline = document.querySelector("#timeline");
const exampleButtons = document.querySelectorAll("[data-example]");

function setIntervals(track, intervals) {
  const markers = intervals.map(([start, end]) => {
    const marker = document.createElement("span");
    marker.className = "interval";
    marker.style.left = `${start}%`;
    marker.style.width = `${end - start}%`;
    return marker;
  });
  track.replaceChildren(...markers);
}

function showExample(key) {
  const example = examples[key];
  activeFrame.parentElement.dataset.clip = key;
  document.querySelector("#dataset").textContent = example.dataset;
  document.querySelector("#demo-query").textContent = example.query;
  document.querySelector("#clip-length").textContent = `${example.duration.toFixed(1)} s`;
  document.querySelector("#demo-score").textContent = `${example.iou}% IoU on this query`;
  timeline.setAttribute("aria-label", example.summary);
  setIntervals(document.querySelector("#truth-track"), example.truth);
  setIntervals(document.querySelector("#prediction-track"), example.prediction);

  const frames = example.times.map((time, index) => {
    const button = document.createElement("button");
    const thumbnail = document.createElement("img");
    const timestamp = document.createElement("span");
    const label = `${time.toFixed(1)} s`;
    button.type = "button";
    button.setAttribute("aria-label", `View frame at ${time.toFixed(1)} seconds`);
    thumbnail.src = `assets/${key}-${index + 1}.webp`;
    thumbnail.alt = "";
    timestamp.textContent = label;
    timestamp.setAttribute("aria-hidden", "true");
    button.append(thumbnail, timestamp);
    button.addEventListener("click", () => selectFrame(index));
    return button;
  });
  filmstrip.replaceChildren(...frames);

  function selectFrame(index) {
    const time = example.times[index];
    activeFrame.src = `assets/${key}-${index + 1}.webp`;
    activeFrame.alt = `${example.scene} at ${time.toFixed(1)} seconds`;
    document.querySelector("#frame-time").textContent = `${time.toFixed(1)} s`;
    timeline.style.setProperty("--cursor", `${100 * time / example.duration}%`);
    frames.forEach((frame, position) => {
      frame.setAttribute("aria-pressed", String(position === index));
    });
  }

  selectFrame(1);
  exampleButtons.forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.example === key));
  });
}

exampleButtons.forEach(button => {
  button.addEventListener("click", () => showExample(button.dataset.example));
});
showExample("omtg");

const charts = {
  "model-size": {
    file: "model-size-performance.webp",
    label: "model-size",
    alt: "Two plots compare mean mIoU and R1 at IoU 0.5 against billions of model parameters.",
    caption: "GAM and GAM-High achieve higher mean grounding scores than similarly sized VLM baselines.",
  },
  flops: {
    file: "flops-performance.webp",
    label: "inference FLOPs",
    alt: "Two plots compare mean mIoU and R1 at IoU 0.5 against inference TFLOPs per query.",
    caption: "GAM 0.8B scores 44.4 mIoU using 57.41 TFLOPs per query. Qwen3.6-27B scores 43.5 mIoU using 662.20 TFLOPs per query.",
  },
};

const chartButtons = document.querySelectorAll("[data-chart]");
const chartLink = document.querySelector("#chart-link");
const chartImage = document.querySelector("#result-chart");
const chartCaption = document.querySelector("#chart-caption");

chartButtons.forEach(button => {
  button.addEventListener("click", () => {
    const chart = charts[button.dataset.chart];
    const url = `assets/${chart.file}`;
    chartImage.src = url;
    chartImage.alt = chart.alt;
    chartLink.href = url;
    chartLink.setAttribute("aria-label", `Open the ${chart.label} chart at full size`);
    chartCaption.textContent = chart.caption;
    chartButtons.forEach(option => {
      option.setAttribute("aria-pressed", String(option === button));
    });
  });
});
