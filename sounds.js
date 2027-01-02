// Audio system using HTML5 Audio elements
let soundEnabled = true;
const audioCache = {};

// Create audio elements for each sound
function createAudioElement(audioPath) {
  if (audioCache[audioPath]) {
    return audioCache[audioPath];
  }
  const audio = new Audio(audioPath);
  audio.preload = 'auto';
  audioCache[audioPath] = audio;
  return audio;
}

// Play a sound from a file
function playAudio(audioPath, volume = 1.0) {
  if (!soundEnabled) return;
  
  try {
    const audio = createAudioElement(audioPath);
    audio.volume = volume;
    audio.currentTime = 0;
    audio.play().catch(() => {
      // Silently handle autoplay restrictions
    });
  } catch (error) {
    console.warn('Could not play audio:', error);
  }
}

// Generate a simple beep sound using Web Audio API (fallback)
function playSound(frequency, duration, type = 'sine', volume = 0.3) {
  if (!soundEnabled) return;

  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const now = audioContext.currentTime;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();

    osc.connect(gain);
    gain.connect(audioContext.destination);

    osc.frequency.value = frequency;
    osc.type = type;
    
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

    osc.start(now);
    osc.stop(now + duration);
  } catch (error) {
    console.warn('Could not play sound:', error);
  }
}

// Strike sound - female umpire calling strike
function playStrikeSound() {
  playAudio('female_umpire_strike.mp3', 0.8);
}

// Ball sound - female umpire calling ball
function playBallSound() {
  playAudio('female_umpire_ball.mp3', 0.8);
}

// Hit sound - ascending tones
function playHitSound() {
  playSound(523, 0.15, 'sine', 0.3);
  setTimeout(() => playSound(659, 0.15, 'sine', 0.3), 160);
  setTimeout(() => playSound(784, 0.15, 'sine', 0.3), 320);
}

// Whiff/Miss sound - descending tones
function playMissSound() {
  playSound(784, 0.15, 'sine', 0.3);
  setTimeout(() => playSound(523, 0.15, 'sine', 0.3), 160);
  setTimeout(() => playSound(330, 0.15, 'sine', 0.3), 320);
}

// Strike out sound - umpire yelling
function playStrikeOutSound() {
  playAudio('strike-out.mp3', 0.8);
}

// Play appropriate sound based on result
function playSoundForResult(result) {
  if (!soundEnabled) return;

  // Play strike-out sound if strike three
  if (result.strikeCount === 3 && !result.swung) {
    // Looking strike three
    playStrikeOutSound();
  } else if (result.strikeCount === 3 && result.swung && result.contact === false) {
    // Swinging strike three (whiff)
    playAudio('swoosh.mp3', 0.7);
    setTimeout(() => playStrikeOutSound(), 500);
  } else if (result.swung && result.contact === false) {
    // Regular swing and miss (whiff)
    playAudio('swoosh.mp3', 0.7);
  } else if (!result.swung) {
    // Hitter took the pitch - play umpire strike or ball call
    if (result.pitchCall?.includes('STRIKE')) {
      playStrikeSound();
    } else {
      playBallSound();
    }
  } else if (result.contact === true) {
    // Contact made - play hit sound
    playHitSound();
  }
}

// Toggle sound on/off
function toggleSound() {
  soundEnabled = !soundEnabled;
  const button = document.getElementById('sound-toggle');
  if (button) {
    button.classList.toggle('sound-off', !soundEnabled);
    button.setAttribute('aria-pressed', soundEnabled);
    button.title = soundEnabled ? 'Mute sounds (Click to toggle)' : 'Unmute sounds (Click to toggle)';
    button.textContent = soundEnabled ? '🔊' : '🔇';
  }
  localStorage.setItem('soundEnabled', soundEnabled);
  return soundEnabled;
}

// Initialize on page load
document.addEventListener('click', () => {
  // Initialize on first user interaction for autoplay policy
}, { once: true });

// Load saved sound preference
window.addEventListener('load', () => {
  const saved = localStorage.getItem('soundEnabled');
  if (saved !== null) {
    soundEnabled = saved === 'true';
  }
  updateSoundButtonState();
});

function updateSoundButtonState() {
  const button = document.getElementById('sound-toggle');
  if (button) {
    button.classList.toggle('sound-off', !soundEnabled);
    button.setAttribute('aria-pressed', soundEnabled);
    button.textContent = soundEnabled ? '🔊' : '🔇';
  }
}
