const keyboard = document.querySelector(".keyboard");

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
		<div class="white-bg key-width-secOne"></div>
	</div>

	<div class="grid grid-white-black">
		<div class="white-bg key-width-secTwo"></div>
		<div class="black-bg key-width-secTwo"></div>
	</div>
</div>
`;
const rightOfBlackHtml = `
<div>
	<div class="grid grid-white-black">
		<div class="white-bg key-width-secTwo border-top"></div>
		<div class="black-bg key-width-secTwo"></div>
	</div>

	<div class="grid grid-full-width">
		<div class="white-bg key-width-secOne"></div>
	</div>
</div>
`;
const middleOfBlackHtml = `
<div>
	<div class="grid grid-white-black">
		<div class="white-bg key-width-secTwo border-top"></div>
		<div class="black-bg key-width-secTwo"></div>
	</div>

	<div class="grid grid-full-width">
		<div class="white-bg key-width-secThree"></div>
	</div>

	<div class="grid grid-white-black">
		<div class="white-bg key-width-secTwo"></div>
		<div class="black-bg key-width-secTwo"></div>
	</div>
</div>
`;
const fullWhiteHtml = `
<div>
	<div class="grid grid-full-width border-top">
		<div class="white-bg key-width-secFull"></div>
	</div>
</div>
`;

// adds the next grid rows to keyboard represeting the next white note
// for some cursed reason the very right key is fully white without any black keys around it, so we need an extra case for that
function populateNextWhiteNote(octaveOffset, noteTypeOverride = noteType.none) {
    if (octaveOffset < 0) {
        console.error("Octave offset must be non-negative.");
        return;
    }
    if (octaveOffset >= keysInOctave) {
        console.error("Octave offset must be less than or equal to 6.");
        return;
    }

    // hard to explain. look at a keyboard and you'll see.
    // there's a pair of two black keys, (between 0, 1, and 2), and a pair of three black keys (between 3, 4, 5, and 6).
    // these save where around the current input key the adjacent black keys are
    let noteType = noteTypes.none;
    if ([0, 3].includes(octaveOffset)) {
        noteType = noteTypes.leftOfBlack;
    }
    if ([1, 4, 5].includes(octaveOffset)) {
        noteType = noteTypes.middleOfBlack;
    }
    if ([2, 6].includes(octaveOffset)) {
        noteType = noteTypes.rightOfBlack;
    }

    if (noteTypeOverride !== noteTypes.none) {
        noteType = noteTypeOverride;
    }

    let html = "";
    switch (noteType) {
        case noteTypes.leftOfBlack:
            html = leftOfBlackHtml;
            break;
        case noteTypes.rightOfBlack:
            html = rightOfBlackHtml;
            break;
        case noteTypes.middleOfBlack:
            html = middleOfBlackHtml;
            break;
        case noteTypes.fullWhite:
            html = fullWhiteHtml;
            break;
        default:
            html = "eyo wtf is happenign this text aint supposed to be here";
            break;
    }
    keyboard.insertAdjacentHTML("beforeend", html);
}

let startingOctaveOffset = 5;
for (let i = 0; i < totalWhiteKeys; i++) {
    const octaveOffset = (i + startingOctaveOffset) % keysInOctave;
    let noteTypeOverride = noteTypes.none;
    if (i == totalWhiteKeys - 1) noteTypeOverride = noteTypes.fullWhite;
    if (i == 0) noteTypeOverride = noteTypes.leftOfBlack;
    populateNextWhiteNote(octaveOffset, noteTypeOverride);
}
