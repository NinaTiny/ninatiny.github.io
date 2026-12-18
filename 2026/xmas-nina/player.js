"use strict";

const audio = document.querySelector("#audio");
const play = document.querySelector("#play");
const record = document.querySelector("#recordButton");
const seek = document.querySelector("#seek");
const repeat = document.querySelector("#repeat");
const currentTime = document.querySelector("#currentTime");
const duration = document.querySelector("#duration");
const message = document.querySelector("#playerMessage");
const viewport = document.querySelector("#lyricsViewport");
const list = document.querySelector("#lyricsList");
const follow = document.querySelector("#follow");
let activeIndex = -1;
let followLyrics = true;
let programmaticScroll = false;
let scrollTimer;

const formatTime = seconds => {
  if (!Number.isFinite(seconds)) return "--:--";
  const value = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
};

const lines = LYRICS.map(({ time, text }) => {
  const button = document.createElement("button");
  button.className = "lyric";
  button.type = "button";
  button.textContent = text;
  button.setAttribute("aria-label", `${text}，跳转至 ${formatTime(time)}`);
  button.addEventListener("click", () => {
    audio.currentTime = time;
    followLyrics = true;
    update();
    startPlaying();
  });
  list.append(button);
  return button;
});

function scrollToActive(smooth = true) {
  const line = lines[activeIndex];
  if (!line) return;
  programmaticScroll = true;
  viewport.scrollTo({
    top: line.offsetTop - viewport.offsetTop - viewport.clientHeight * 0.4,
    behavior: smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto"
  });
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => { programmaticScroll = false; }, 800);
}

function update() {
  const time = audio.currentTime || 0;
  currentTime.textContent = formatTime(time);
  seek.value = time;
  seek.setAttribute("aria-valuetext", formatTime(time));
  seek.style.setProperty("--progress", `${audio.duration ? time / audio.duration * 100 : 0}%`);
  let index = -1;
  for (let i = 0; i < LYRICS.length && LYRICS[i].time <= time; i++) index = i;
  if (index !== activeIndex) {
    if (activeIndex >= 0) lines[activeIndex].classList.remove("active");
    activeIndex = index;
    if (index >= 0) {
      lines[index].classList.add("active");
      if (followLyrics) scrollToActive();
    }
  }
}

async function startPlaying() {
  try {
    await audio.play();
    message.textContent = "";
  } catch (error) {
    message.textContent = "无法播放音频，请检查文件是否存在或浏览器是否允许播放。";
  }
}

function togglePlay() {
  if (audio.paused) startPlaying();
  else audio.pause();
}

play.addEventListener("click", togglePlay);
record.addEventListener("click", togglePlay);
audio.addEventListener("play", () => {
  document.body.classList.add("playing");
  play.setAttribute("aria-label", "暂停");
  record.setAttribute("aria-label", "暂停歌曲");
});
audio.addEventListener("pause", () => {
  document.body.classList.remove("playing");
  play.setAttribute("aria-label", "播放");
  record.setAttribute("aria-label", "播放歌曲");
});
function setMetadata() {
  seek.max = audio.duration;
  duration.textContent = formatTime(audio.duration);
  update();
}
audio.addEventListener("loadedmetadata", setMetadata);
if (audio.readyState >= 1) setMetadata();
audio.addEventListener("timeupdate", update);
audio.addEventListener("seeked", update);
audio.addEventListener("error", () => { message.textContent = "音频加载失败，请检查歌曲文件。"; });
seek.addEventListener("input", () => { audio.currentTime = Number(seek.value); update(); });
repeat.addEventListener("click", () => {
  audio.loop = !audio.loop;
  repeat.setAttribute("aria-pressed", String(audio.loop));
  repeat.setAttribute("aria-label", audio.loop ? "关闭单曲循环" : "开启单曲循环");
});
viewport.addEventListener("scroll", () => {
  if (!programmaticScroll) followLyrics = false;
});
for (const event of ["wheel", "touchstart", "pointerdown"]) {
  viewport.addEventListener(event, () => { followLyrics = false; }, { passive: true });
}
follow.addEventListener("click", () => { followLyrics = true; scrollToActive(); });
document.addEventListener("keydown", event => {
  if (event.code === "Space" && !event.repeat && !["BUTTON", "INPUT", "A"].includes(document.activeElement.tagName)) {
    event.preventDefault();
    togglePlay();
  }
});
