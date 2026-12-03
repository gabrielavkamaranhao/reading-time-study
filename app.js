// Configure these with your Supabase project's public URL and anon/publishable key.
// Never put a Supabase service-role/secret key in browser code.
const SUPABASE_URL = 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';

// Replace these sample passages with your approved study stimuli before collecting data.
// Keep each passage's text and ID fixed across participants.
const PASSAGES = [
  { id: 1, text: 'A garden can change throughout the day. In the morning, drops of water rest on the leaves, and birds search the soil for insects. By afternoon, the sun has warmed the paths and opened several flowers. Small changes like these make a familiar place interesting to observe.' },
  { id: 2, text: 'The town library is more than a place to borrow books. It offers quiet tables, public computers, and a welcoming room for community events. Some visitors come to study, while others ask for help finding information. The building brings many different kinds of learning together.' },
  { id: 3, text: 'When a team plans a journey, each person may notice something different. One member checks the map, another watches the weather, and someone else keeps track of supplies. Sharing these observations helps the group make thoughtful decisions and respond calmly when plans need to change.' },
  { id: 4, text: 'A paper airplane follows a path shaped by its design and the air around it. A wide wing may help it stay aloft, while a folded nose can affect how steadily it moves. Testing one small change at a time makes it easier to understand why one version travels farther than another.' },
  { id: 5, text: 'At the edge of the city, a path follows a narrow stream. In spring, the water moves quickly beneath the wooden bridge. In summer, tall grasses lean over the banks, and walkers pause to listen. The same route offers a different view in every season.' }
];

const FONTS = [
  { name: 'Verdana', css: 'Verdana, sans-serif' },
  { name: 'Times New Roman', css: '"Times New Roman", serif' },
  { name: 'Comic Sans MS', css: '"Comic Sans MS", "Comic Sans", cursive' },
  { name: 'Courier New', css: '"Courier New", monospace' },
  { name: 'Segoe Script', css: '"Segoe Script", "Brush Script MT", cursive' }
];

const $ = (id) => document.getElementById(id);
const form = $('participant-form');
const setup = $('setup');
const reading = $('reading');
const saving = $('saving');
const complete = $('complete');
const warning = $('configuration-warning');
const passageText = $('passage-text');
const startButton = $('start-passage');
const finishButton = $('finish-passage');
const retryButton = $('retry-save');

let supabaseClient;
let participant;
let participantID;
let passageOrder;
let fontOrder;
let results = [];
let passageIndex = 0;
let startedAt;
let pendingRecord;

function isConfigured() {
  return SUPABASE_URL.startsWith('https://') &&
    !SUPABASE_URL.includes('YOUR_PROJECT_ID') &&
    SUPABASE_ANON_KEY.length > 20 &&
    !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY') &&
    window.supabase?.createClient;
}

function makeParticipantID() {
  const randomPart = (length) => {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (byte) => (byte % 36).toString(36)).join('');
  };
  return `PID-${randomPart(8)}`;
}

function shuffle(items) {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const random = new Uint32Array(1);
    crypto.getRandomValues(random);
    const j = random[0] % (i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function detectDeviceType() {
  const ua = navigator.userAgent;
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) {
    return 'Tablet';
  }
  if (/Mobi|Android|iPhone|iPod/i.test(ua)) return 'Mobile';
  return 'Desktop';
}

function showPassage() {
  const passage = passageOrder[passageIndex];
  const font = fontOrder[passageIndex];
  $('progress').textContent = `Passage ${passageIndex + 1} of ${PASSAGES.length}`;
  $('passage-heading').textContent = `Passage ${passageIndex + 1}`;
  passageText.textContent = passage.text;
  passageText.style.fontFamily = font.css;
  passageText.hidden = true;
  startButton.hidden = false;
  finishButton.hidden = true;
  startButton.focus();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  if (!isConfigured()) {
    warning.hidden = false;
    warning.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  participant = {
    age: Number($('age').value),
    native_language: $('native-language').value.trim(),
    dyslexia: form.elements.dyslexia.value,
    corrective_lenses: form.elements.corrective_lenses.value
  };
  participantID = makeParticipantID();
  passageOrder = shuffle(PASSAGES);
  fontOrder = shuffle(FONTS);
  results = [];
  passageIndex = 0;
  warning.hidden = true;
  setup.hidden = true;
  reading.hidden = false;
  showPassage();
});

startButton.addEventListener('click', () => {
  // Start the clock immediately before revealing the text.
  startedAt = performance.now();
  passageText.hidden = false;
  startButton.hidden = true;
  finishButton.hidden = false;
  finishButton.focus();
});

finishButton.addEventListener('click', () => {
  const elapsedSeconds = (performance.now() - startedAt) / 1000;
  results.push({
    passage_id: passageOrder[passageIndex].id,
    font: fontOrder[passageIndex].name,
    time: Number(elapsedSeconds.toFixed(2))
  });
  passageIndex += 1;

  if (passageIndex < PASSAGES.length) {
    showPassage();
  } else {
    reading.hidden = true;
    saving.hidden = false;
    pendingRecord = makeRecord();
    saveResults();
  }
});

function makeRecord() {
  const record = {
    participant_id: participantID,
    age: participant.age,
    native_language: participant.native_language,
    dyslexia: participant.dyslexia,
    corrective_lenses: participant.corrective_lenses,
    device_type: detectDeviceType(),
    screen_width: window.innerWidth,
    font_order: fontOrder.map((font) => font.name).join(' > '),
    passage_order: passageOrder.map((passage) => passage.id).join(' > '),
    completed: true
  };
  results.forEach((result, index) => {
    const slot = index + 1;
    record[`passage${slot}_id`] = result.passage_id;
    record[`passage${slot}_font`] = result.font;
    record[`passage${slot}_time`] = result.time;
  });
  return record;
}

async function saveResults() {
  retryButton.hidden = true;
  $('completion-message').textContent = 'Your results are being saved.';
  try {
    const { error } = await supabaseClient.from('reading_results').insert([pendingRecord]);
    if (error) throw error;
    saving.hidden = true;
    complete.hidden = false;
    $('completion-message').textContent = 'Your results have been saved. You may now close this page.';
  } catch (error) {
    console.error('Could not save reading study results:', error);
    saving.hidden = true;
    complete.hidden = false;
    $('completion-message').textContent = 'Your reading is complete, but your results could not be saved. Check your connection and try again, or contact the study organizer. Keep this page open.';
    retryButton.hidden = false;
  }
}

retryButton.addEventListener('click', () => {
  complete.hidden = true;
  saving.hidden = false;
  saveResults();
});
