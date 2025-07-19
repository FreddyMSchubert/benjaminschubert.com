const keyboard = document.querySelector(".keyboard");

const whiteNoteNames = ["C", "D", "E", "F", "G", "A", "B"];
const semitoneNames = [
    "C",
    "C#",
    "D",
    "D#",
    "E",
    "F",
    "F#",
    "G",
    "G#",
    "A",
    "A#",
    "B",
];

const sampler = new Tone.Sampler({
    urls: {
        C4: "C4.mp3",
    },
    baseUrl: "https://tonejs.github.io/audio/salamander/",
}).toDestination();

const totalWhiteKeys = 52;
const keysInOctave = 7;

const noteTypes = {
    leftOfBlack: "L",
    rightOfBlack: "R",
    middleOfBlack: "M",
    fullWhite: "F",
    none: "N",
};

const leftOfBlackHtml = `
<div>
	<div class="grid grid-full-width border-top">
		<div class="white-bg key-width-secOne" {{white1}}></div>
	</div>

	<div class="grid grid-white-black">
		<div class="white-bg key-width-secTwo" {{white2}}></div>
		<div class="black-bg key-width-secTwo" {{black1}}></div>
	</div>
</div>
`;
const rightOfBlackHtml = `
<div>
	<div class="grid grid-white-black">
		<div class="white-bg key-width-secTwo border-top" {{white1}}></div>
		<div class="black-bg key-width-secTwo" {{black1}}></div>
	</div>

	<div class="grid grid-full-width">
		<div class="white-bg key-width-secOne" {{white1}}></div>
	</div>
</div>
`;
const middleOfBlackHtml = `
<div>
	<div class="grid grid-white-black">
		<div class="white-bg key-width-secTwo border-top" {{white1}}></div>
		<div class="black-bg key-width-secTwo" {{black1}}></div>
	</div>

	<div class="grid grid-full-width">
		<div class="white-bg key-width-secThree" {{white1}}></div>
	</div>

	<div class="grid grid-white-black">
		<div class="white-bg key-width-secTwo" {{white1}}></div>
		<div class="black-bg key-width-secTwo" {{black2}}></div>
	</div>
</div>
`;
const fullWhiteHtml = `
<div>
	<div class="grid grid-full-width border-top">
		<div class="white-bg key-width-secFull" {{white1}}></div>
	</div>
</div>
`;

// adds the next grid rows to keyboard represeting the next white note
// for some cursed reason the very right key is fully white without any black keys around it, so we need an extra case for that
function populateNextWhiteNote(
    octaveOffset,
    octaveNumber,
    noteTypeOverride = noteTypes.none
) {
    if (octaveOffset < 0) {
        console.error("Octave offset must be non-negative.");
        return;
    }
    if (octaveOffset >= keysInOctave) {
        console.error("Octave offset must be less than or equal to 6.");
        return;
    }

    let noteType = noteTypeOverride;
    if (!noteType) {
        if ([0, 3].includes(octaveOffset)) noteType = "L";
        else if ([2, 6].includes(octaveOffset)) noteType = "R";
        else if ([1, 4, 5].includes(octaveOffset)) noteType = "M";
        else noteType = "F";
    }

    const whiteNote = whiteNoteNames[octaveOffset] + octaveNumber;
    const neighbors = getBlackNeighbors(octaveOffset, octaveNumber);

    let black1Key = "";
    let black1Note = "";
    if (neighbors.left) {
        let prevOffset = octaveOffset - 1;
        let prevOctave = octaveNumber;
        if (prevOffset < 0) {
            prevOffset += keysInOctave;
            prevOctave -= 1;
        }
        black1Key = `${prevOffset + 0.5}-${prevOctave}`;
        black1Note = neighbors.left;
    } else if (neighbors.right) {
        black1Key = `${octaveOffset + 0.5}-${octaveNumber}`;
        black1Note = neighbors.right;
    }

    let black2Key = "";
    let black2Note = "";
    if (neighbors.right && noteType === noteTypes.middleOfBlack) {
        black2Key = `${octaveOffset + 0.5}-${octaveNumber}`;
        black2Note = neighbors.right;
    }

    // Build attribute strings
    const attrs = {
        white1: `data-key="${octaveOffset}-${octaveNumber}" data-note="${whiteNote}"`,
        white2: `data-key="${octaveOffset}-${octaveNumber}" data-note="${whiteNote}"`,
        white3: `data-key="${octaveOffset}-${octaveNumber}" data-note="${whiteNote}"`,
        black1: black1Note
            ? `data-key="${black1Key}" data-note="${black1Note}"`
            : "",
        black2: black2Note
            ? `data-key="${black2Key}" data-note="${black2Note}"`
            : "",
    };

    let html = "";
    switch (noteType) {
        case "L":
            html = leftOfBlackHtml;
            break;
        case "R":
            html = rightOfBlackHtml;
            break;
        case "M":
            html = middleOfBlackHtml;
            break;
        case "F":
            html = fullWhiteHtml;
            break;
    }

    for (const [key, val] of Object.entries(attrs)) {
        const re = new RegExp(`{{${key}}}`, "g");
        html = html.replace(re, val);
    }

    keyboard.insertAdjacentHTML(
        "beforeend",
        `<div class="note-container">${html}</div>`
    );
}

const startingOctaveOffset = 5;
const startingOctaveNumber = 0;
for (let i = 0; i < totalWhiteKeys; i++) {
    const octaveOffset = (i + startingOctaveOffset) % keysInOctave;
    const octaveNumber =
        startingOctaveNumber +
        Math.floor((i + startingOctaveOffset) / keysInOctave);
    const override = i === 0 ? "L" : i === totalWhiteKeys - 1 ? "F" : null;
    populateNextWhiteNote(octaveOffset, octaveNumber, override);
}

function getBlackNeighbors(offset, octave) {
    // Compute current semitone index
    const whiteName = whiteNoteNames[offset];
    let semitoneIndex = semitoneNames.indexOf(whiteName);
    // If pitch is beyond E->F or B->C adjust
    if (semitoneIndex === -1) {
        // map E->E(4), F->F(5), B->B(11), C->C(0)
        semitoneIndex =
            whiteName === "E"
                ? 4
                : whiteName === "F"
                ? 5
                : whiteName === "B"
                ? 11
                : 0;
    }
    const neighbors = {};
    // left neighbor if exists
    if (semitoneIndex > 0 && semitoneNames[semitoneIndex - 1].includes("#")) {
        let idx = semitoneIndex - 1;
        let oct = octave;
        if (idx === 11) {
            oct -= 1;
        }
        neighbors.left = semitoneNames[idx] + oct;
    }
    // right neighbor if exists
    if (semitoneIndex < 11 && semitoneNames[semitoneIndex + 1].includes("#")) {
        let idx = semitoneIndex + 1;
        let oct = octave;
        if (idx === 0) {
            oct += 1;
        }
        neighbors.right = semitoneNames[idx] + oct;
    }
    return neighbors;
}

const activeNotes = new Set();
keyboard.addEventListener("pointerdown", (e) => {
    const target = e.target.closest("[data-key]");
    if (!target) return;
    const keyId = target.getAttribute("data-key");
    if (activeNotes.has(keyId)) return;
    activeNotes.add(keyId);

    document
        .querySelectorAll(`[data-key="${keyId}"]`)
        .forEach((el) => el.classList.add("pressed"));

    const note = target.getAttribute("data-note");
    sampler.triggerAttack(note);
});

keyboard.addEventListener("pointerup", (e) => {
    const target = e.target.closest("[data-key]");
    if (!target) return;
    const keyId = target.getAttribute("data-key");
    if (!activeNotes.has(keyId)) return;
    activeNotes.delete(keyId);

    document
        .querySelectorAll(`[data-key="${keyId}"]`)
        .forEach((el) => el.classList.remove("pressed"));
    const note = target.getAttribute("data-note");
    sampler.triggerRelease(note);
});

let started = false;
document.body.addEventListener(
    "pointerdown",
    () => {
        if (!started) {
            Tone.start();
            started = true;
        }
    },
    { once: true }
);
