const audio = document.querySelector('#audio');
const fileInput = document.querySelector('#fileInput');
const playlist = document.querySelector('#playlist');
const emptyState = document.querySelector('#emptyState');
const trackCount = document.querySelector('#trackCount');
const songTitle = document.querySelector('#songTitle');
const songArtist = document.querySelector('#songArtist');
const albumArt = document.querySelector('#albumArt');
const playButton = document.querySelector('#btnPlay');
const previousButton = document.querySelector('#btnPrev');
const nextButton = document.querySelector('#btnNext');
const progressBar = document.querySelector('#progressBar');
const currentTimeLabel = document.querySelector('#currentTime');
const durationLabel = document.querySelector('#duration');
const volumeSlider = document.querySelector('#volume');
const volumeButton = document.querySelector('#volumeButton');
const autoplayToggle = document.querySelector('#autoplayToggle');
const playingIndicator = document.querySelector('#playingIndicator');
const playerMessage = document.querySelector('#playerMessage');

const tracks = [];
let currentIndex = -1;
let lastVolume = Number(volumeSlider.value);
let selectionVersion = 0;

function announce(message, isError = false) {
  playerMessage.textContent = message;
  playerMessage.classList.toggle('visible', Boolean(message));
  playerMessage.classList.toggle('is-error', isError);
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
}

function setPlaybackState(isPlaying) {
  playButton.classList.toggle('is-playing', isPlaying);
  playButton.setAttribute('aria-label', isPlaying ? 'Pause' : 'Play');
  playingIndicator.classList.toggle('visible', isPlaying);
  playingIndicator.setAttribute('aria-label', isPlaying ? 'Playing' : 'Not playing');
  albumArt.classList.toggle('spinning', isPlaying);
}

function renderPlaylist() {
  playlist.replaceChildren();
  tracks.forEach((track, index) => {
    const item = document.createElement('li');
    item.className = 'playlist-item';
    item.classList.toggle('active', index === currentIndex);
    item.setAttribute('aria-current', index === currentIndex ? 'true' : 'false');
    item.setAttribute('role', 'button');
    item.setAttribute('tabindex', '0');
    item.setAttribute('aria-label', `Play ${track.title}`);

    const number = document.createElement('span');
    number.className = 'track-number';
    number.textContent = String(index + 1).padStart(2, '0');

    const artwork = document.createElement('span');
    artwork.className = 'mini-art';
    artwork.setAttribute('aria-hidden', 'true');
    artwork.textContent = '♫';

    const info = document.createElement('span');
    info.className = 'item-info';
    const title = document.createElement('span');
    title.className = 'item-title';
    title.textContent = track.title;
    const artist = document.createElement('span');
    artist.className = 'item-artist';
    artist.textContent = track.artist;
    info.append(title, artist);

    const duration = document.createElement('span');
    duration.className = 'item-duration';
    duration.textContent = formatTime(track.duration);
    item.append(number, artwork, info, duration);

    item.addEventListener('click', () => selectTrack(index, true));
    item.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        selectTrack(index, true);
      }
    });
    playlist.append(item);
  });

  trackCount.textContent = String(tracks.length);
  emptyState.classList.toggle('visible', tracks.length === 0);
  playlist.hidden = tracks.length === 0;
  for (const control of [playButton, previousButton, nextButton, progressBar]) {
    control.disabled = tracks.length === 0;
  }
}

function updateTrackDetails() {
  const track = tracks[currentIndex];
  if (!track) return;

  songTitle.textContent = track.title;
  songArtist.textContent = track.artist;
  durationLabel.textContent = formatTime(track.duration);
  currentTimeLabel.textContent = '0:00';
  progressBar.value = '0';
  renderPlaylist();
}

function selectTrack(index, shouldPlay = false) {
  if (index < 0 || index >= tracks.length) return;
  selectionVersion += 1;
  currentIndex = index;
  audio.src = tracks[index].url;
  audio.load();
  updateTrackDetails();
  setPlaybackState(false);
  if (shouldPlay) playTrack();
}

async function playTrack() {
  if (currentIndex < 0) return;
  const version = selectionVersion;
  const track = tracks[currentIndex];
  announce(`Loading ${track.title}…`);
  try {
    await audio.play();
    if (version !== selectionVersion) return;
    announce(`Playing ${track.title}`);
  } catch (error) {
    if (version !== selectionVersion) return;
    setPlaybackState(false);
    announce(`Unable to play ${track.title}. Try a standard MP3 or WAV file; this file may be damaged or mislabeled.`, true);
    console.error('Audio playback failed:', error);
  }
}

function addFiles(fileList) {
  const addedTracks = Array.from(fileList)
    .filter(file => file.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(file.name))
    .map(file => {
      const fileTitle = file.name.replace(/\.[^.]+$/, '').trim() || 'Untitled track';
      const [artist, ...titleParts] = fileTitle.split(/\s+-\s+/);
      const hasArtist = titleParts.length > 0 && artist && titleParts.join(' - ').trim();
      return {
        title: hasArtist ? titleParts.join(' - ').trim() : fileTitle,
        artist: hasArtist ? artist : 'Unknown artist',
        duration: 0,
        url: URL.createObjectURL(file)
      };
    });

  if (!addedTracks.length) {
    announce('No supported audio files were selected. Choose an audio file such as MP3 or WAV.', true);
    return;
  }

  const wasEmpty = tracks.length === 0;
  tracks.push(...addedTracks);
  renderPlaylist();
  announce(`${addedTracks.length} ${addedTracks.length === 1 ? 'track' : 'tracks'} added to your library.`);
  if (wasEmpty) selectTrack(0);
}

playButton.addEventListener('click', () => {
  if (audio.paused) playTrack();
  else audio.pause();
});

previousButton.addEventListener('click', () => {
  if (currentIndex < 0) return;
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }
  selectTrack((currentIndex - 1 + tracks.length) % tracks.length, true);
});

nextButton.addEventListener('click', () => {
  if (tracks.length) selectTrack((currentIndex + 1) % tracks.length, true);
});

fileInput.addEventListener('change', () => {
  addFiles(fileInput.files);
  fileInput.value = '';
});

audio.addEventListener('play', () => setPlaybackState(true));
audio.addEventListener('pause', () => {
  if (audio.paused) setPlaybackState(false);
});
audio.addEventListener('loadedmetadata', () => {
  if (currentIndex < 0) return;
  tracks[currentIndex].duration = audio.duration;
  durationLabel.textContent = formatTime(audio.duration);
  renderPlaylist();
});

audio.addEventListener('timeupdate', () => {
  if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
  progressBar.value = String(Math.round((audio.currentTime / audio.duration) * 1000));
  currentTimeLabel.textContent = formatTime(audio.currentTime);
});

progressBar.addEventListener('input', () => {
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    audio.currentTime = (Number(progressBar.value) / 1000) * audio.duration;
  }
});

audio.addEventListener('ended', () => {
  if (autoplayToggle.checked && tracks.length) {
    selectTrack((currentIndex + 1) % tracks.length, true);
  } else {
    setPlaybackState(false);
  }
});

audio.addEventListener('error', () => {
  if (currentIndex < 0 || audio.currentSrc !== tracks[currentIndex].url) return;
  setPlaybackState(false);
  announce(`Could not play ${tracks[currentIndex].title}. This file may be damaged, mislabeled, or unsupported; try a standard MP3 or WAV file.`, true);
});

volumeSlider.addEventListener('input', () => {
  audio.volume = Number(volumeSlider.value);
  if (audio.volume > 0) lastVolume = audio.volume;
  volumeButton.classList.toggle('muted', audio.volume === 0);
  volumeButton.setAttribute('aria-label', audio.volume === 0 ? 'Unmute' : 'Mute');
});

volumeButton.addEventListener('click', () => {
  if (audio.volume === 0) {
    audio.volume = lastVolume || 0.75;
    volumeSlider.value = String(audio.volume);
  } else {
    lastVolume = audio.volume;
    audio.volume = 0;
    volumeSlider.value = '0';
  }
  volumeButton.classList.toggle('muted', audio.volume === 0);
  volumeButton.setAttribute('aria-label', audio.volume === 0 ? 'Unmute' : 'Mute');
});

window.addEventListener('beforeunload', () => {
  for (const track of tracks) URL.revokeObjectURL(track.url);
});

audio.volume = Number(volumeSlider.value);
renderPlaylist();
