"use strict";

// All drawings use a 480 × 600 trim area. Only fixed sample data enters SVG markup.
const Artwork = (() => {
  const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");
  const label = (x, y, size, copy, attrs = "") =>
    `<text x="${x}" y="${y}" font-size="${size}" ${attrs}>${copy}</text>`;
  const end = 'text-anchor="end"';
  const serif = 'font-family="Georgia, Times New Roman, serif"';
  const heavy = 'font-weight="bold"';
  const bar = y => `<path stroke="currentColor" stroke-width="1.6" d="M23 ${y}h434"/>`;
  const black = "#191915";
  const cream = "#f5eedb";
  const vermilion = "#fa4b21";
  const blue = "#163bbb";
  const burgundy = "#621e36";

  function forma() {
    // Rotate and translate a family of ellipses along a smooth diagonal.
    const ribbon = repeat(36, i => {
      const t = i / 35;
      const x = 44 + 389 * t;
      const y = 428 - 151 * t + 25 * Math.sin(2 * Math.PI * t);
      const angle = -35 - t * 119;
      return `<ellipse transform="translate(${x} ${y}) rotate(${angle})" rx="59" ry="140"/>`;
    });
    return `
      ${label(13, 124, 149, "Forma", heavy + ' dx="0 0 0 6 0" letter-spacing="-7" textLength="371" lengthAdjust="spacingAndGlyphs"')}
      <g transform="translate(426 52)">
        ${repeat(6, i => `<rect transform="rotate(${30 * i})" x="-4.2" y="-31" width="8.4" height="62"/>`)}
      </g>
      ${bar(144)}
      ${label(23, 164, 12, "A JOURNAL OF VISUAL CULTURE", heavy + ' letter-spacing=".7"')}
      ${label(457, 164, 12, "ISSUE   07", end + " " + heavy)}
      <svg y="178" width="480" height="353" viewBox="0 178 480 353" overflow="hidden">
        <circle cx="253" cy="354" r="170" fill="${vermilion}"/>
        <g fill="none" stroke="${black}" stroke-width="5.6">${ribbon}</g>
      </svg>
      ${bar(543)}
      ${label(23, 576, 23, "Rhythm and Repetition", heavy + ' letter-spacing="-.9"')}
      ${label(457, 575, 12, "SPRING 2027", end + " " + heavy)}
    `;
  }

  function undertow() {
    return `
      ${label(24, 38, 13, "COASTAL EDITIONS", 'letter-spacing="2"')}
      ${label(456, 38, 14, "12", end)}
      ${repeat(21, i => `<path transform="translate(0 ${i * 17})" stroke="${cream}" stroke-width="6" fill="none"
        d="M-20 102Q87 ${12 + 4 * i} 218 98T500 82"/>`)}
      ${label(20, 533, 104, "Undertow", serif + ' letter-spacing="-1.5" textLength="436" lengthAdjust="spacingAndGlyphs"')}
      ${bar(550)}
      ${label(24, 579, 15, "Stories from the outer islands")}
      ${label(456, 579, 15, "Volume II", end)}
    `;
  }

  function interval() {
    return `
      ${label(18, 95, 112, "Interval", serif + ' font-style="italic" letter-spacing="-2" textLength="380" lengthAdjust="spacingAndGlyphs"')}
      ${label(453, 40, 15, "04", end)}
      ${bar(118)}
      <g transform="translate(24 140)">
        ${repeat(20, i => `<g transform="translate(${i % 5 * 86.4} ${Math.floor(i / 5) * 96})">
          <path d="M0 0h86.4v96A86.4 96 0 0 1 0 0Z" transform="rotate(${i % 2 * 180} 43.2 48)"/>
          <circle cx="${i % 2 ? 72 : 14}" cy="${i % 2 ? 16 : 80}" r="12"/></g>`)}
      </g>
      ${bar(548)}
      ${label(23, 578, 17, "Chamber Music Series", heavy)}
      ${label(456, 578, 17, "April 2027", end)}
    `;
  }

  function fieldwork() {
    return `
      ${label(20, 90, 94, "Fieldwork", heavy + ' letter-spacing="-3.5" textLength="418" lengthAdjust="spacingAndGlyphs"')}
      ${label(25, 126, 21, "Observations on urban space")}
      ${repeat(7, i => `<path fill="none" stroke="${black}" stroke-width="24"
        d="M${-200 + i * 66} 600l195-212v-105l180-115"/>`)}
      <rect y="540" width="480" height="60"/>
      ${label(23, 579, 18, "RESEARCH BULLETIN     /     03", 'fill="#d1ed69" ' + heavy)}
    `;
  }

  function nocturne() {
    return `
      ${label(240, 49, 14, "MUSIC AFTER DARK", 'text-anchor="middle" letter-spacing="4"')}
      <g transform="translate(240 250)" fill="none" stroke="${cream}" stroke-width="1.4">
        ${repeat(40, i => `<ellipse rx="52" ry="179" transform="rotate(${4.5 * i})"/>`)}
      </g>
      <circle cx="240" cy="250" r="41" fill="#9eaeff"/>
      ${label(22, 523, 103, "Nocturne", serif + ' letter-spacing="-1.5" textLength="430" lengthAdjust="spacingAndGlyphs"')}
      ${label(240, 571, 15, "A RECITAL IN THREE PARTS", 'text-anchor="middle" letter-spacing="2"')}
    `;
  }

  function clay() {
    return `
      ${label(22, 82, 83, "Clay Index", heavy + ' letter-spacing="-5"')}
      ${bar(106)}
      <path d="M24 292a126 160 0 0 0 252 0zM103 132h172v138H103zM298 132h158v320H298z"/>
      <circle cx="84" cy="201" r="64" fill="${black}"/>
      <path fill="${black}" d="M298 452V280a158 172 0 0 1 158 172zM24 471h432v36H24z"/>
      ${bar(535)}
      ${label(23, 574, 22, "New Ceramics", heavy)}
      ${label(457, 574, 22, "2027", end)}
    `;
  }

  const jobs = [
    { id: "PM-1048", version: 3, name: "Forma", type: "Magazine cover", edition: "Issue 07",
      size: 240, stock: "Natural uncoated", weight: 250, run: "2,500",
      inks: [["Black", black], ["Vermilion", vermilion]], ground: cream, draw: forma,
      description: "Black elliptical bands twist across a vermilion disc on cream paper." },
    { id: "PM-1047", version: 2, name: "Undertow", type: "Book cover", edition: "Volume II",
      size: 160, stock: "Ivory vellum", weight: 300, run: "850",
      inks: [["Ultramarine", blue]], ground: blue, foreground: cream, draw: undertow,
      description: "Ivory waves flow across a field of ultramarine." },
    { id: "PM-1046", version: 1, name: "Interval", type: "Concert poster", edition: "April 2027",
      size: 400, stock: "Blush uncoated", weight: 170, run: "350",
      inks: [["Mulberry", burgundy]], ground: "#f4bfca", draw: interval,
      description: "Mulberry quarter circles and dots form a grid on pink stock." },
    { id: "PM-1045", version: 4, name: "Fieldwork", type: "Bulletin cover", edition: "No. 03",
      size: 200, stock: "Citron recycled", weight: 220, run: "1,200",
      inks: [["Black", black]], ground: "#d1ed69", draw: fieldwork,
      description: "Stepped black lines on citron stock." },
    { id: "PM-1044", version: 2, name: "Nocturne", type: "Recital program", edition: "Front cover",
      size: 144, stock: "Ivory smooth", weight: 200, run: "600",
      inks: [["Midnight", "#151d40"], ["Iris", "#9eaeff"]], ground: "#151d40", foreground: cream, draw: nocturne,
      description: "A radial rosette surrounds an iris blue moon." },
    { id: "PM-1043", version: 1, name: "Clay Index", type: "Exhibition catalog", edition: "2027 edition",
      size: 216, stock: "Warm white felt", weight: 280, run: "450",
      inks: [["Terracotta", "#c64a2a"], ["Black", black]], ground: "#f6e6c8", draw: clay,
      description: "An arrangement of terracotta and black vessels." }
  ];

  function printMarks(job) {
    const target = (x, y) => `<g transform="translate(${x} ${y})">
      <circle r="5.5"/><path d="M-9 0h18M0 -9V9"/></g>`;
    const crop = (x, y, sx, sy) => `<path transform="translate(${x} ${y}) scale(${sx} ${sy})" d="M5 0h18M0 5v18"/>`;
    return `
      <g fill="none" stroke="#292922" stroke-width=".9">
        ${crop(40,40,-1,-1)}${crop(520,40,1,-1)}${crop(40,640,-1,1)}${crop(520,640,1,1)}
        ${target(280,20)}${target(280,660)}${target(20,340)}${target(540,340)}
      </g>
      <g font-family="Consolas, monospace" font-size="8.5" letter-spacing=".55" fill="#34332e">
        ${label(51, 663, 9.5, job.id + "   /   V0" + job.version)}
        ${label(509, 663, 9.5, job.size + " × " + job.size * 1.25 + " MM", end)}
      </g>
      ${job.inks.map(([, color], i) => repeat(5, j =>
        `<rect x="${512 - (job.inks.length - i) * 53 + j * 10}" y="15" width="10" height="10" fill="${color}" opacity="${1 - j * .2}"/>`)).join("")}
    `;
  }

  function svg(job, marks, thumbnail = false) {
    const view = marks ? "0 0 560 680" : "40 40 480 600";
    const accessible = thumbnail ? 'aria-hidden="true"' : `role="img" aria-label="${job.name}. ${job.description}"`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" ${accessible}>
      ${marks ? printMarks(job) : ""}
      <svg x="40" y="40" width="480" height="600" viewBox="0 0 480 600" overflow="hidden">
        <rect width="480" height="600" fill="${job.ground}"/>
        <g fill="${job.foreground || job.inks[0][1]}" color="${job.foreground || job.inks[0][1]}"
          font-family="Arial, sans-serif">${job.draw()}</g>
      </svg>
    </svg>`;
  }
  return { jobs, svg };
})();
