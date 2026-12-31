(function() {
  const player = document.getElementById("player");
  const heart = document.querySelector(".img");
  const tracks = (window.playlistFiles || []).filter(name => /\.(mp3|mp4)$/i.test(name));
  if (!tracks.length) return;

  let current = 0;
  function startPlayback() {
    player.play().catch(error => {
      if (error.name === "NotAllowedError") {
        heart.addEventListener("mouseenter", startPlayback, { once: true });
        heart.addEventListener("click", startPlayback);
        heart.addEventListener("keydown", playWithKeyboard);
      }
    });
  }

  function playWithKeyboard(event) {
    if (event.key === "Enter" || event.key === " ") startPlayback();
  }

  player.addEventListener("playing", () => {
    heart.removeEventListener("mouseenter", startPlayback);
    heart.removeEventListener("click", startPlayback);
    heart.removeEventListener("keydown", playWithKeyboard);
  });

  function playTrack() {
    player.src = "playlist/" + encodeURIComponent(tracks[current]);
    startPlayback();
  }

  player.addEventListener("ended", () => {
    if (current + 1 < tracks.length) {
      current++;
      playTrack();
    }
  });
  playTrack();
})();
