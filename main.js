const examples = {
  omtg: {
    dataset: "OMTG-Bench",
    scene: "OMTG-Bench studio conversation",
    query: "Again in the studio, the man and the woman are talking.",
    source: "https://huggingface.co/datasets/insomnia7/omtg_bench",
    duration: 165.8,
    times: [0, 7, 20, 40, 60, 80, 110, 140, 157, 161],
    openingFrame: 2,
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
    source: "https://www.youtube.com/watch?v=UZg6k8DdL0c",
    duration: 175.1,
    times: [0, 45, 70.3, 80, 89.9, 100, 116, 138, 154, 171],
    openingFrame: 3,
    iou: "98.0",
    truth: [[38.7, 52.7]],
    prediction: [[38.7, 52.4]],
    summary: "GAM predicts one interval that almost completely overlaps the annotated faucet installation.",
  },
};

const video = document.querySelector("#demo-video");
const videoExtension = video.canPlayType('video/webm; codecs="vp9"') ? "webm" : "mp4";
const filmstrip = document.querySelector("#filmstrip");
const timeline = document.querySelector("#timeline");
const frameTime = document.querySelector("#frame-time");
const exampleButtons = document.querySelectorAll("[data-example]");
let activeExample;
let frameButtons = [];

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
  const openingTime = example.times[example.openingFrame];
  activeExample = example;
  video.pause();
  const asset = `assets/${key}-demo.${videoExtension}`;
  video.poster = `assets/${key}-${openingTime}s.webp`;
  video.setAttribute("aria-label", example.scene);
  if (video.getAttribute("src") !== asset) {
    video.src = asset;
    video.load();
  }

  document.querySelector("#dataset").textContent = example.dataset;
  document.querySelector("#demo-query").textContent = example.query;
  document.querySelector("#clip-length").textContent = `${example.duration.toFixed(1)} s`;
  document.querySelector("#demo-score").textContent = `${example.iou}% IoU on this query`;
  document.querySelector("#demo-source").href = example.source;
  timeline.setAttribute("aria-label", example.summary);
  setIntervals(document.querySelector("#truth-track"), example.truth);
  setIntervals(document.querySelector("#prediction-track"), example.prediction);

  frameButtons = example.times.map(time => {
    const button = document.createElement("button");
    const thumbnail = document.createElement("img");
    const timestamp = document.createElement("span");
    button.type = "button";
    button.setAttribute("aria-label", `View frame at ${time.toFixed(1)} seconds`);
    thumbnail.src = `assets/${key}-${time}s.webp`;
    thumbnail.alt = "";
    timestamp.textContent = `${time}s`;
    timestamp.setAttribute("aria-hidden", "true");
    button.append(thumbnail, timestamp);
    button.addEventListener("click", () => seekTo(time));
    return button;
  });
  filmstrip.replaceChildren(...frameButtons);
  filmstrip.scrollLeft = 0;

  seekTo(openingTime);
  exampleButtons.forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.example === key));
  });
}

function seekTo(time) {
  video.currentTime = time;
  updatePlayhead(time);
}

function updatePlayhead(time) {
  const { duration, times } = activeExample;
  frameTime.textContent = `${time.toFixed(1)} s`;
  timeline.style.setProperty("--cursor", `${100 * Math.min(time, duration) / duration}%`);
  const nextFrame = times.findIndex(frame => frame > time + .05);
  const currentFrame = nextFrame === -1 ? times.length - 1 : Math.max(nextFrame - 1, 0);
  if (frameButtons[currentFrame]?.getAttribute("aria-pressed") !== "true") {
    frameButtons.forEach((button, index) => {
      button.setAttribute("aria-pressed", String(index === currentFrame));
    });
  }
}

video.addEventListener("timeupdate", () => {
  if (video.readyState >= HTMLMediaElement.HAVE_METADATA) {
    updatePlayhead(video.currentTime);
  }
});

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
