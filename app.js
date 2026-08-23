const content = document.querySelector("#timeline-content");
const status = document.querySelector("#timeline-status");
const nav = document.querySelector("#chapter-nav");
const search = document.querySelector("#search");

const clean = (value) => value
  .replace(/<[^>]+>/g, "")
  .replace(/\\*\\*(.*?)\\*\\*/g, "<strong>$1</strong>")
  .replace(/\\*(.*?)\\*/g, "<em>$1</em>")
  .replace(/\\\`(.*?)\\\`/g, "<code>$1</code>")
  .replace(/\\n/g, " ")
  .trim();

function parseTimeline(markdown) {
  const chapters = [];
  const blocks = Array.from(markdown.matchAll(/<details>\\s*<summary>(.*?)<\\/summary>([\\s\\S]*?)<\\/details>/g));
  blocks.forEach((block, chapterIndex) => {
    const entries = [];
    const entryPattern = /##\\s+([^\\n]+)\\n+###\\s+([^\\n]+)\\n+([\\s\\S]*?)(?=\\n---|\\n##\\s|$)/g;
    Array.from(block[2].matchAll(entryPattern)).forEach((match) => {
      entries.push({ time: clean(match[1]), title: clean(match[2]), text: clean(match[3]) });
    });
    chapters.push({ title: clean(block[1]), entries, number: String(chapterIndex + 1).padStart(2, "0") });
  });
  return chapters;
}

function render(chapters, query) {
  const needle = (query || "").toLowerCase().trim();
  const visible = chapters.map((chapter) => ({
    title: chapter.title,
    number: chapter.number,
    entries: chapter.entries.filter((entry) =>
      !needle || [entry.time, entry.title, entry.text].join(" ").toLowerCase().includes(needle)
    )
  })).filter((chapter) => chapter.entries.length);

  nav.innerHTML = chapters.map((chapter) =>
    '<a href="#chapter-' + chapter.number + '">' + chapter.title + '</a>'
  ).join("");

  if (!visible.length) {
    content.innerHTML = '<div class="no-results">No moments found. Try another track name or phrase.</div>';
    return;
  }

  content.innerHTML = visible.map((chapter) =>
    '<section class="chapter" id="chapter-' + chapter.number + '">' +
      '<div class="chapter__head"><span class="chapter__number">CHAPTER ' + chapter.number + '</span><h3>' + chapter.title + '</h3></div>' +
      '<div class="entries">' +
        chapter.entries.map((entry) =>
          '<article class="entry"><div class="entry__time">' + entry.time + '</div><div><h4 class="entry__title">' +
          entry.title + '</h4><p class="entry__text">' + (entry.text || "No note recorded for this moment.") + '</p></div></article>'
        ).join("") +
      '</div></section>'
  ).join("");
}

fetch("timeline.txt")
  .then((response) => {
    if (!response.ok) throw new Error("Timeline unavailable");
    return response.text();
  })
  .then((markdown) => {
    const chapters = parseTimeline(markdown);
    render(chapters);
    status.textContent = chapters.reduce((sum, chapter) => sum + chapter.entries.length, 0) +
      " documented moments · filter by track, time, or note";
    search.addEventListener("input", () => render(chapters, search.value));
  })
  .catch(() => {
    status.textContent = "The archive could not be loaded.";
    content.innerHTML = '<div class="no-results">Please open the source timeline directly.</div>';
  });
