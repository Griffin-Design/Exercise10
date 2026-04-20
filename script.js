document.addEventListener("DOMContentLoaded", () => {

  const palette = document.getElementById("palette");
  const button = document.getElementById("generateBtn");
  const clearBtn = document.getElementById("clearBtn");
  const title = document.getElementById("title");
  const canvas = document.getElementById("paintCanvas");

  const WAVE_SPEED = 70;
  const PALETTE_SPEED = 250;

  /* ---------------------------
     TITLE SETUP
  ----------------------------*/
  if (title) {
    title.innerHTML = title.textContent
      .split("")
      .map(char => `<span>${char}</span>`)
      .join("");
  }

  function hexToRgb(hex) {
    const cleanHex = hex.replace(/^#/, "");
    const rgb = [];
    for (let i = 0; i < 6; i += 2) {
      rgb.push(parseInt(cleanHex.substr(i, 2), 16));
    }
    return { r: rgb[0], g: rgb[1], b: rgb[2] };
  }

  function blendColors(color1, color2, progress) {
    const c1 = hexToRgb(color1);
    const c2 = hexToRgb(color2);

    return `rgb(
      ${Math.round(c1.r + (c2.r - c1.r) * progress)},
      ${Math.round(c1.g + (c2.g - c1.g) * progress)},
      ${Math.round(c1.b + (c2.b - c1.b) * progress)}
    )`;
  }

  /* ---------------------------
     BUTTON ANIMATION
  ----------------------------*/
  function animateButton(colors) {
    const color = colors[Math.floor(Math.random() * colors.length)];

    button.classList.add("pressed");
    setTimeout(() => button.classList.remove("pressed"), 150);

    button.style.boxShadow = `0 0 25px ${color}`;
    setTimeout(() => (button.style.boxShadow = ""), 400);
  }

  /* ---------------------------
     TITLE WAVE
  ----------------------------*/
  function animateTitle(colors) {
    const letters = document.querySelectorAll("#title span");

    letters.forEach((letter, i) => {
      const color = colors[i % colors.length];

      setTimeout(() => {
        letter.style.color = color;
        letter.classList.add("wave");

        setTimeout(() => {
          letter.classList.remove("wave");
          letter.style.color = "white";
        }, 400);

      }, i * WAVE_SPEED);
    });
  }

  /* ---------------------------
     SPARKS
  ----------------------------*/
  function createSparks(colors, x, y) {
    for (let i = 0; i < 15; i++) {
      const spark = document.createElement("div");
      spark.className = "spark";

      const color = colors[Math.floor(Math.random() * colors.length)];
      spark.style.background = color;

      const angle = Math.random() * Math.PI * 2;
      const distance = Math.random() * 80 + 20;

      spark.style.setProperty("--x", Math.cos(angle) * distance + "px");
      spark.style.setProperty("--y", Math.sin(angle) * distance + "px");

      spark.style.left = x + "px";
      spark.style.top = y + "px";

      document.body.appendChild(spark);

      setTimeout(() => spark.remove(), 700);
    }
  }

  /* ---------------------------
     CANVAS SYSTEM (CLEAN + FIXED)
  ----------------------------*/

  let ctx;
  let painting = false;

  let brushColors = ["#ff0000", "#00ff00", "#0000ff"];
  let colorIndex = 0;
  let hueProgress = 0;
  let lastTime = 0;

  let lastX = 0;
  let lastY = 0;

  if (canvas) {
    ctx = canvas.getContext("2d");

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }

    resize();
    window.addEventListener("resize", resize);

    function startDraw(e) {
      painting = true;
      document.body.classList.add("painting");

      const rect = canvas.getBoundingClientRect();
      lastX = e.clientX - rect.left;
      lastY = e.clientY - rect.top;
    }

    function stopDraw() {
      painting = false;
      document.body.classList.remove("painting");
    }

    function draw(e) {
      if (!painting) return;

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const now = performance.now();
      const delta = now - lastTime;
      lastTime = now;

      const c1 = brushColors[colorIndex % brushColors.length];
      const c2 = brushColors[(colorIndex + 1) % brushColors.length];

      hueProgress += delta * 0.002;
      if (hueProgress >= 1) {
        hueProgress = 0;
        colorIndex++;
      }

      ctx.lineWidth = 18;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = blendColors(c1, c2, hueProgress);

      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(x, y);
      ctx.stroke();

      lastX = x;
      lastY = y;
    }

    canvas.addEventListener("mousedown", startDraw);
    canvas.addEventListener("mouseup", stopDraw);
    canvas.addEventListener("mouseleave", stopDraw);
    canvas.addEventListener("mousemove", draw);
  }

  /* ---------------------------
     COLOR API
  ----------------------------*/
  async function getColors() {
    try {
      const randomHex = Math.floor(Math.random() * 16777215)
        .toString(16)
        .padStart(6, "0");

      const res = await fetch(
        `https://www.thecolorapi.com/scheme?hex=${randomHex}&mode=analogic&count=5`
      );

      const data = await res.json();
      const colors = data.colors.map(c => c.hex.value);

      brushColors = colors;
      colorIndex = 0;
      hueProgress = 0;
      lastTime = 0;

      palette.innerHTML = "";

      animateButton(colors);

      const rect = button.getBoundingClientRect();
      createSparks(colors, rect.left + rect.width / 2, rect.top + rect.height / 2);

      animateTitle(colors);

      colors.forEach((color, i) => {
        const div = document.createElement("div");
        div.className = "color-box";
        div.style.background = color;
        div.textContent = color;

        palette.appendChild(div);

        setTimeout(() => {
          div.style.opacity = "1";
          div.style.transform = "translateX(0)";
        }, i * PALETTE_SPEED);
      });

    } catch (err) {
      console.error(err);
      palette.innerHTML = "<p>API failed</p>";
    }
  }

  /* ---------------------------
     CLEAR CANVAS BUTTON (NEW FIX)
  ----------------------------*/
// Inside the clearBtn.addEventListener block
clearBtn.addEventListener("click", () => {
  const effect = document.createElement('div');
  effect.className = 'clear-effect';
  document.body.appendChild(effect);

  let animationStartTime;
  let waveY = -100;

  function animateWave() {
    const now = performance.now();
    if (!animationStartTime) animationStartTime = now;

    const elapsed = (now - animationStartTime) / 2000; // Animation duration: 2 seconds
    waveY = -100 + (elapsed * 200); // Move from top to bottom

    if (waveY < 100) {
      requestAnimationFrame(animateWave);
    } else {
      // Animation complete, clear everything
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      effect.remove();
      animationStartTime = null;
      return;
    }

    // Draw a soft, erasing wave using subtle blue color for visibility
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(173, 216, 230, 0.4)';
    ctx.fillRect(0, waveY - 5, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'source-over'; // Reset
  }

  animateWave();
});


  /* ---------------------------
     EVENTS
  ----------------------------*/
  button.addEventListener("click", getColors);
  getColors();

});
