/*
 * Settings
 */
var settings = {
  particles: {
    length: 500, // maximum amount of particles
    duration: 2, // particle duration in sec
    velocity: 100, // particle velocity in pixels/sec
    effect: -0.75, // play with this for a nice effect
    size: 30, // particle size in pixels
  },
};

/*
 * RequestAnimationFrame polyfill by Erik M?ller
 */
(function() {
  var b = 0;
  var c = ["ms", "moz", "webkit", "o"];
  for (var a = 0; a < c.length && !window.requestAnimationFrame; ++a) {
    window.requestAnimationFrame = window[c[a] + "RequestAnimationFrame"];
    window.cancelAnimationFrame =
      window[c[a] + "CancelAnimationFrame"] ||
      window[c[a] + "CancelRequestAnimationFrame"];
  }
  if (!window.requestAnimationFrame) {
    window.requestAnimationFrame = function(h, e) {
      var d = new Date().getTime();
      var f = Math.max(0, 16 - (d - b));
      var g = window.setTimeout(function() {
        h(d + f);
      }, f);
      b = d + f;
      return g;
    };
  }
  if (!window.cancelAnimationFrame) {
    window.cancelAnimationFrame = function(d) {
      clearTimeout(d);
    };
  }
})();

/*
 * Point class
 */
var Point = (function() {
  function Point(x, y) {
    this.x = typeof x !== "undefined" ? x : 0;
    this.y = typeof y !== "undefined" ? y : 0;
  }
  Point.prototype.clone = function() {
    return new Point(this.x, this.y);
  };
  Point.prototype.length = function(length) {
    if (typeof length == "undefined")
      return Math.sqrt(this.x * this.x + this.y * this.y);
    this.normalize();
    this.x *= length;
    this.y *= length;
    return this;
  };
  Point.prototype.normalize = function() {
    var length = this.length();
    this.x /= length;
    this.y /= length;
    return this;
  };
  return Point;
})();

/*
 * Particle class
 */
var heartPointer = { x: 0, y: 0, remaining: 0 };
var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

var sparkleImage = (function() {
  var sprite = document.createElement("canvas");
  sprite.width = sprite.height = 40;
  var context = sprite.getContext("2d");
  context.translate(20, 20);
  context.fillStyle = "#fff9ff";
  context.shadowColor = "#ff69c4";
  context.shadowBlur = 6;
  context.beginPath();
  context.moveTo(0, -9);
  context.quadraticCurveTo(1, -1, 6, 0);
  context.quadraticCurveTo(1, 1, 0, 9);
  context.quadraticCurveTo(-1, 1, -6, 0);
  context.quadraticCurveTo(-1, -1, 0, -9);
  context.fill();
  return sprite;
})();

function drawSparkle(context, x, y, shine) {
  var radius = 20 * shine;
  context.globalAlpha = shine;
  context.drawImage(sparkleImage, x - radius, y - radius, radius * 2, radius * 2);
}

var Particle = (function() {
  function Particle() {
    this.position = new Point();
    this.offset = new Point();
    this.springVelocity = new Point();
    this.velocity = new Point();
    this.acceleration = new Point();
    this.age = 0;
  }
  Particle.prototype.initialize = function(x, y, dx, dy) {
    this.sparkleAge = Math.random() < 0.24 ? 0.55 + Math.random() : -1;
    this.offset.x = this.offset.y = 0;
    this.springVelocity.x = this.springVelocity.y = 0;
    this.position.x = x;
    this.position.y = y;
    this.velocity.x = dx;
    this.velocity.y = dy;
    this.acceleration.x = dx * settings.particles.effect;
    this.acceleration.y = dy * settings.particles.effect;
    this.age = 0;
  };
  Particle.prototype.update = function(deltaTime) {
    this.position.x += this.velocity.x * deltaTime;
    this.position.y += this.velocity.y * deltaTime;
    this.velocity.x += this.acceleration.x * deltaTime;
    this.velocity.y += this.acceleration.y * deltaTime;
    this.age += deltaTime;

    var targetX = 0, targetY = 0;
    if (heartPointer.remaining > 0 && !reducedMotion.matches) {
      var dx = this.position.x - heartPointer.x;
      var dy = this.position.y - heartPointer.y;
      var distance = Math.sqrt(dx * dx + dy * dy);
      if (distance < 90) {
        var force = 12 * (1 - distance / 90) / Math.max(distance, 1);
        targetX = dx * force;
        targetY = dy * force;
      }
    }
    // A damped spring lets the rim overshoot slightly as it settles.
    var dt = Math.min(deltaTime, 1 / 30);
    var spring = this.springVelocity;
    spring.x += ((targetX - this.offset.x) * 400 - spring.x * 16) * dt;
    spring.y += ((targetY - this.offset.y) * 400 - spring.y * 16) * dt;
    this.offset.x += spring.x * dt;
    this.offset.y += spring.y * dt;
  };
  Particle.prototype.draw = function(context, image) {
    function ease(t) {
      return --t * t * t + 1;
    }
    var size = image.width * ease(this.age / settings.particles.duration);
    context.globalAlpha = 1 - this.age / settings.particles.duration;
    context.drawImage(
      image,
      this.position.x + this.offset.x - size / 2,
      this.position.y + this.offset.y - size / 2,
      size,
      size
    );
    var shine = 1 - Math.abs(this.age - this.sparkleAge) / 0.24;
    if (shine > 0 && !reducedMotion.matches) {
      drawSparkle(context, this.position.x + this.offset.x,
        this.position.y + this.offset.y, shine);
    }
  };
  return Particle;
})();

/*
 * ParticlePool class
 */
var ParticlePool = (function() {
  var particles,
    firstActive = 0,
    firstFree = 0,
    duration = settings.particles.duration;

  function ParticlePool(length) {
    // create and populate particle pool
    particles = new Array(length);
    for (var i = 0; i < particles.length; i++)
      particles[i] = new Particle();
  }
  ParticlePool.prototype.add = function(x, y, dx, dy) {
    particles[firstFree].initialize(x, y, dx, dy);

    // handle circular queue
    firstFree++;
    if (firstFree == particles.length) firstFree = 0;
    if (firstActive == firstFree) firstActive++;
    if (firstActive == particles.length) firstActive = 0;
  };
  ParticlePool.prototype.update = function(deltaTime) {
    var i;

    // update active particles
    if (firstActive < firstFree) {
      for (i = firstActive; i < firstFree; i++)
        particles[i].update(deltaTime);
    }
    if (firstFree < firstActive) {
      for (i = firstActive; i < particles.length; i++)
        particles[i].update(deltaTime);
      for (i = 0; i < firstFree; i++) particles[i].update(deltaTime);
    }

    // remove inactive particles
    while (
      particles[firstActive].age >= duration &&
      firstActive != firstFree
    ) {
      firstActive++;
      if (firstActive == particles.length) firstActive = 0;
    }
  };
  ParticlePool.prototype.draw = function(context, image) {
    var i;
    // draw active particles
    if (firstActive < firstFree) {
      for (i = firstActive; i < firstFree; i++)
        particles[i].draw(context, image);
    }
    if (firstFree < firstActive) {
      for (i = firstActive; i < particles.length; i++)
        particles[i].draw(context, image);
      for (i = 0; i < firstFree; i++) particles[i].draw(context, image);
    }
  };
  return ParticlePool;
})();

/*
 * Putting it all together
 */
(function(canvas) {
  var photo = document.querySelector(".img");
  var lastHeartTime = -35;

  function createTrailHeart(event) {
    if (photo.classList.contains("editing")) return;
    if (reducedMotion.matches || event.timeStamp - lastHeartTime < 35) return;
    lastHeartTime = event.timeStamp;
    var heart = document.createElement("span");
    heart.className = "trail-heart";
    heart.setAttribute("aria-hidden", "true");
    heart.textContent = "\u2764";
    heart.style.left = event.clientX + "px";
    heart.style.top = event.clientY + "px";
    heart.style.fontSize = 12 + Math.random() * 10 + "px";
    heart.style.setProperty("--drift", Math.random() * 36 - 18 + "px");
    document.body.appendChild(heart);
    setTimeout(function() { heart.remove(); }, 800);
  }

  photo.addEventListener("mousemove", createTrailHeart);
  var pendingPointer;
  var touchMode = false;
  var touchRevealed = false;
  function queuePointer(event) {
    if (photo.classList.contains("editing")) return;
    touchMode = event.pointerType === "touch";
    if (event.type === "pointerdown") {
      touchRevealed = touchMode && photo.contains(event.target) && !touchRevealed;
    }
    pendingPointer = event;
  }
  window.addEventListener("pointermove", queuePointer);
  window.addEventListener("pointerdown", queuePointer);
  function interactWithHeart(event) {
    var bounds = canvas.getBoundingClientRect();
    heartPointer.x = (event.clientX - bounds.left) * canvas.width / bounds.width;
    heartPointer.y = (event.clientY - bounds.top) * canvas.height / bounds.height;
    heartPointer.remaining = 0.15;
    burstAtEdge(event);
  }

  var context = canvas.getContext("2d"),
    particles = new ParticlePool(settings.particles.length),
    particleRate = settings.particles.length / settings.particles.duration, // particles/sec
    time;

  // get point on heart with -PI <= t <= PI
  function pointOnHeart(t) {
    return new Point(
      160 * Math.pow(Math.sin(t), 3),
      130 * Math.cos(t) -
      50 * Math.cos(2 * t) -
      20 * Math.cos(3 * t) -
      10 * Math.cos(4 * t) +
      25
    );
  }

  // Sample the middle of the moving particle band once.
  var edgePoints = [];
  for (var angle = -Math.PI; angle < Math.PI; angle += 0.05) {
    edgePoints.push(pointOnHeart(angle));
  }

  var lastBurstTime = -105;
  var lastRippleTime = -280;
  function burstAtEdge(event) {
    if (reducedMotion.matches || event.timeStamp - lastBurstTime < 105) return;
    var x = heartPointer.x - canvas.width / 2;
    var y = canvas.height / 2 - heartPointer.y;
    var nearEdge = edgePoints.some(function(point) {
      var dx = x - point.x * 1.18;
      var dy = y - point.y * 1.18;
      return dx * dx + dy * dy < 40 * 40;
    });
    if (!nearEdge) return;

    lastBurstTime = event.timeStamp;
    if (event.timeStamp - lastRippleTime >= 280) {
      lastRippleTime = event.timeStamp;
      var ripple = document.createElement("span");
      ripple.className = "water-ripple";
      ripple.style.left = event.clientX + "px";
      ripple.style.top = event.clientY + "px";
      document.body.appendChild(ripple);
      setTimeout(function() { ripple.remove(); }, 720);
    }
    var outward = Math.atan2(-y, x);
    for (var i = 0; i < 7; i++) {
      var direction = outward + (i - 3 + Math.random() - 0.5) * 0.44;
      launchHeart(event, direction);
    }
  }

  function launchHeart(event, direction) {
    var distance = 65 + Math.random() * 115;
    var heart = document.createElement("span");
    heart.className = "burst-heart";
    heart.setAttribute("aria-hidden", "true");
    heart.textContent = "\u2764";
    heart.style.left = event.clientX + "px";
    heart.style.top = event.clientY + "px";
    heart.style.fontSize = 9 + Math.random() * 12 + "px";
    heart.style.setProperty("--dx", Math.cos(direction) * distance + "px");
    heart.style.setProperty("--dy", Math.sin(direction) * distance - 85 + "px");
    heart.style.setProperty("--spin", Math.random() * 240 - 120 + "deg");
    document.body.appendChild(heart);
    setTimeout(function() { heart.remove(); }, 850);
  }

  // creating the particle image using a dummy canvas
  var image = (function() {
    var canvas = document.createElement("canvas"),
      context = canvas.getContext("2d");
    canvas.width = settings.particles.size;
    canvas.height = settings.particles.size;
    // helper function to create the path
    function to(t) {
      var point = pointOnHeart(t);
      point.x =
        settings.particles.size / 2 +
        (point.x * settings.particles.size) / 350;
      point.y =
        settings.particles.size / 2 -
        (point.y * settings.particles.size) / 350;
      return point;
    }
    // create the path
    context.beginPath();
    var t = -Math.PI;
    var point = to(t);
    context.moveTo(point.x, point.y);
    while (t < Math.PI) {
      t += 0.01; // baby steps!
      point = to(t);
      context.lineTo(point.x, point.y);
    }
    context.closePath();
    // create the fill
    var pink = context.createLinearGradient(0, 0, 0, canvas.height);
    pink.addColorStop(0, "#fff0fa");
    pink.addColorStop(0.35, "#ff91d2");
    pink.addColorStop(0.75, "#ff3197");
    pink.addColorStop(1, "#dc106e");
    context.fillStyle = pink;
    context.fill();
    // create the image
    var image = new Image();
    image.src = canvas.toDataURL();
    return image;
  })();

  var cover = document.getElementById("heart-cover");
  var coverContext = cover.getContext("2d");
  var photoImage = photo.querySelector("img");
  var reveal = 0;
  var innerHearts = [];
  var gridSize = 35;

  function resetInnerHeart(heart) {
    heart.x = (heart.column + Math.random()) * cover.width / gridSize;
    heart.y = (heart.row + Math.random()) * cover.height / gridSize;
    heart.duration = 2 + Math.random() * 2;
    heart.size = 18 + Math.random() * 16;
    heart.phase = Math.random() * Math.PI * 2;
    var angle = Math.atan2(heart.y - cover.height / 2, heart.x - cover.width / 2);
    var spread = 55 + Math.random() * 85;
    heart.scatterX = Math.cos(angle) * spread;
    heart.scatterY = Math.sin(angle) * spread - 30;
    heart.delay = Math.random() * 0.35;
    heart.age = 0;
  }

  for (var i = 0; i < gridSize * gridSize; i++) {
    var heart = { column: i % gridSize, row: Math.floor(i / gridSize) };
    resetInnerHeart(heart);
    heart.age = Math.random() * heart.duration;
    innerHearts.push(heart);
  }

  function drawInnerHearts(deltaTime) {
    coverContext.clearRect(0, 0, cover.width, cover.height);
    var hovered = touchMode ? touchRevealed : photo.matches(":hover, :focus-visible");
    deltaTime = Math.min(deltaTime, 0.1);
    // Reverse from the current progress, even midway through a transition.
    if (photo.classList.contains("editing")) {
      reveal = 1;
    } else if (reducedMotion.matches) {
      reveal = hovered ? 1 : 0;
    } else {
      reveal = hovered ? Math.min(1, reveal + deltaTime / 1.2)
                       : Math.max(0, reveal - deltaTime / 1.5);
    }
    photoImage.style.opacity = reveal * reveal * (3 - 2 * reveal);
    photo.classList.toggle("is-revealed", reveal === 1);
    if (reducedMotion.matches || reveal === 1) return;
    for (var i = 0; i < innerHearts.length; i++) {
      var heart = innerHearts[i];
      heart.age += deltaTime;
      if (heart.age >= heart.duration) resetInnerHeart(heart);
      var t = Math.max(0, Math.min(1, (reveal - heart.delay) / 0.65));
      if (t === 1) continue;
      var progress = heart.age / heart.duration;
      var glow = Math.sin(progress * Math.PI);
      // Wrap moving centers so the edges stay as dense as the middle.
      var x = (heart.x + 13 * Math.sin(heart.phase + progress * 5) + cover.width) % cover.width;
      var y = (heart.y + (0.5 - progress) * 74 + cover.height) % cover.height;
      var scatter = t * t * (3 - 2 * t);
      x += heart.scatterX * scatter;
      y += heart.scatterY * scatter;
      var size = heart.size * (0.7 + glow * 0.3) * (1 - 0.7 * scatter);
      coverContext.globalAlpha = glow * (1 - scatter);
      coverContext.drawImage(image, x - size / 2, y - size / 2, size, size);
      if (heart.size > 33 && glow > 0.96) {
        drawSparkle(coverContext, x, y, (glow - 0.96) * 25 * (1 - scatter));
      }
    }
  }

  var emissionRemainder = 0;
  function render() {
    // next animation frame
    requestAnimationFrame(render);

    // update time
    var newTime = new Date().getTime() / 1000,
      deltaTime = Math.min(0.1, newTime - (time || newTime));
    time = newTime;
    if (pendingPointer) {
      interactWithHeart(pendingPointer);
      pendingPointer = null;
    }
    drawInnerHearts(deltaTime);

    // clear canvas
    context.clearRect(0, 0, canvas.width, canvas.height);

    // create new particles
    emissionRemainder += particleRate * deltaTime;
    var amount = Math.floor(emissionRemainder);
    emissionRemainder -= amount;
    for (var i = 0; i < amount; i++) {
      var pos = pointOnHeart(Math.PI - 2 * Math.PI * Math.random());
      var dir = pos.clone().length(settings.particles.velocity);
      particles.add(
        canvas.width / 2 + pos.x,
        canvas.height / 2 - pos.y,
        dir.x,
        -dir.y
      );
    }

    // update and draw particles
    particles.update(deltaTime);
    heartPointer.remaining = Math.max(0, heartPointer.remaining - deltaTime);
    particles.draw(context, image);
  }

  // CSS scales the fixed drawing coordinates together with the photo.
  requestAnimationFrame(render);
})(document.getElementById("pinkboard"));
