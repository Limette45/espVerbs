<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Spanish Verb Practice</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;font-family:Arial,sans-serif;background:#fff;color:#222}
.container{width:min(92%,620px);margin:0 auto;padding:30px 0 50px}
h1{text-align:center;font-size:26px;margin:0 0 28px}
.panel{border:1px solid #ddd;border-radius:12px;padding:18px;margin-bottom:20px}
.panel-title{font-size:15px;font-weight:700;margin:0 0 12px}
.file-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
button,.file-button{border:0;border-radius:8px;padding:12px 15px;font-size:15px;cursor:pointer;background:#222;color:#fff}
button:disabled{opacity:.45;cursor:not-allowed}
.file-button{display:inline-block}
input[type=file]{display:none}
.status{font-size:13px;color:#666;margin:10px 0 0;overflow-wrap:anywhere}
label.selector-label{display:block;font-size:14px;font-weight:bold;color:#666;margin:0 0 8px}
select{width:100%;padding:13px 14px;font-size:17px;border:1px solid #ccc;border-radius:8px;background:#fff}
.question-card{margin-top:42px;text-align:center}
.verb{font-size:34px;font-weight:bold;margin:0 0 18px;overflow-wrap:anywhere}
.question{font-size:22px;min-height:32px;margin:0 0 12px}
.english-label{font-size:12px;color:#777;letter-spacing:.04em;margin:0 0 8px}
.english{font-size:25px;font-weight:600;min-height:34px;margin:0 0 34px}
.answer-box{min-height:110px;display:flex;justify-content:center;align-items:center;border:1px solid #ccc;border-radius:8px;cursor:pointer;padding:18px}
.hint{color:#666;font-size:17px}
.answer{font-size:34px;font-weight:bold;overflow-wrap:anywhere}
.hidden{display:none!important}
.next-button{width:100%;margin-top:18px}
.notice{font-size:13px;line-height:1.5;color:#666;margin-top:14px}
@media(max-width:500px){
.container{padding-top:24px}
.question-card{margin-top:38px;padding:30px 20px 22px;border:1px solid #ddd;border-radius:14px}
.verb{font-size:30px}.question{font-size:20px}.english{font-size:23px}
}
</style>
</head>
<body>
<main class="container">
<h1>Spanish Verb Practice</h1>

<label class="selector-label" for="verbSelect">Choose verbs</label>
<select id="verbSelect" disabled>
<option value="random">Random</option>
</select>

<section class="question-card">
<div class="verb" id="verbDisplay">Import verb data to begin</div>
<div class="question" id="questionDisplay"></div>
<div class="english-label">ENGLISH STRUCTURE</div>
<div class="english" id="englishDisplay"></div>
<div class="answer-box" id="answerBox">
<span class="hint" id="clickText">Show the answer</span>
<span class="answer hidden" id="answerDisplay"></span>
</div>
<button class="next-button hidden" id="nextButton" type="button">Next</button>
</section>

<section class="panel">
<p class="panel-title">Verb conjugation file</p>
<div class="file-row">
<label class="file-button" for="fileInput">Import verb-conj.txt</label>
<input id="fileInput" type="file" accept=".txt,text/plain">
<button id="clearDataButton" type="button">Clear saved data</button>
</div>
<p class="status" id="dataStatus">No verb data loaded. Import your verb-conj.txt file.</p>
<p class="notice">Imported data is saved in this browser's Local Storage. Import the TXT again after editing it.</p>
</section>
</main>

<script>
"use strict";

const STORAGE_KEY = "spanishVerbConjugations_v1";

const questionTypes = [
  {key:"presente", label:"現在"},
  {key:"futuro", label:"未来"},
  {key:"preterito", label:"点過去"},
  {key:"imperfecto", label:"線過去"},
  {key:"condicional", label:"条件法"},
  {key:"subjuntivoPresente", label:"接続法現在"},
  {key:"subjuntivoImperfecto", label:"接続法過去 (-ra)"}
];

const extraQuestions = [
  {key:"gerundio", label:"現在分詞"},
  {key:"participio", label:"過去分詞"},
  {key:"imperativoTú", label:"tú 命令形"}
];

const persons = ["yo","tú","él","nosotros","ellos"];
const englishPersons = ["I","you","he","we","they"];

const verbSelect = document.getElementById("verbSelect");
const verbDisplay = document.getElementById("verbDisplay");
const questionDisplay = document.getElementById("questionDisplay");
const englishDisplay = document.getElementById("englishDisplay");
const answerBox = document.getElementById("answerBox");
const answerDisplay = document.getElementById("answerDisplay");
const clickText = document.getElementById("clickText");
const nextButton = document.getElementById("nextButton");
const fileInput = document.getElementById("fileInput");
const dataStatus = document.getElementById("dataStatus");
const clearDataButton = document.getElementById("clearDataButton");

let verbs = {};
let currentAnswer = "";
let answerVisible = false;

function randomItem(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function parseVerbText(text) {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line.length > 0);

  const parsed = {};
  let index = 0;

  while (index < lines.length) {
    const verbName = lines[index++];

    if (!/^[a-záéíóúüñ]+$/i.test(verbName)) {
      throw new Error("Invalid verb name: " + verbName);
    }
    if (parsed[verbName]) {
      throw new Error("Duplicate verb: " + verbName);
    }
    if (index + 7 >= lines.length) {
      throw new Error("Incomplete data block for: " + verbName);
    }

    const verbData = {};
    const categoryKeys = [
      "presente",
      "futuro",
      "preterito",
      "imperfecto",
      "condicional",
      "subjuntivoPresente",
      "subjuntivoImperfecto"
    ];

    for (const category of categoryKeys) {
      const forms = lines[index++].split(/\s+/);
      if (forms.length !== 5) {
        throw new Error(
          verbName + " / " + category + ": expected 5 forms, found " + forms.length
        );
      }
      verbData[category] = {};
      persons.forEach((person, i) => {
        verbData[category][person] = forms[i];
      });
    }

    const extraForms = lines[index++].split(/\s+/);
    if (extraForms.length !== 3) {
      throw new Error(
        verbName + " / extra: expected 3 forms, found " + extraForms.length
      );
    }

    verbData.extra = {
      gerundio: extraForms[0],
      participio: extraForms[1],
      imperativoTú: extraForms[2]
    };

    parsed[verbName] = verbData;
  }

  if (Object.keys(parsed).length === 0) {
    throw new Error("No verbs found in the file.");
  }

  return parsed;
}

function saveVerbs(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function loadSavedVerbs() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return {};
    const data = JSON.parse(saved);
    return data && typeof data === "object" ? data : {};
  } catch (error) {
    return {};
  }
}

function populateVerbSelect() {
  const currentValue = verbSelect.value;
  verbSelect.innerHTML = "";

  const randomOption = document.createElement("option");
  randomOption.value = "random";
  randomOption.textContent = "Random";
  verbSelect.appendChild(randomOption);

  Object.keys(verbs).forEach(verb => {
    const option = document.createElement("option");
    option.value = verb;
    option.textContent = verb;
    verbSelect.appendChild(option);
  });

  verbSelect.disabled = Object.keys(verbs).length === 0;
  if (verbs[currentValue]) verbSelect.value = currentValue;
  else verbSelect.value = "random";
}

function updateDataStatus(message) {
  const count = Object.keys(verbs).length;
  dataStatus.textContent = count
    ? count + " verbs loaded and saved in this browser. " + message
    : message;
}

function getEnglishStructure(category, personIndex) {
  const person = englishPersons[personIndex];

  switch (category) {
    case "presente":
      return ["I do","you do","he does","we do","they do"][personIndex];
    case "futuro":
      return person + " will do";
    case "preterito":
      return person + " did";
    case "imperfecto":
      return ["I was doing","you were doing","he was doing","we were doing","they were doing"][personIndex];
    case "condicional":
      return person + " would do";
    case "subjuntivoPresente":
      return "that " + ["I do","you do","he does","we do","they do"][personIndex];
    case "subjuntivoImperfecto":
      return "if " + person + " did";
    case "gerundio":
      return "doing";
    case "participio":
      return "done";
    case "imperativoTú":
      return "Do!";
    default:
      return "";
  }
}

function generateQuestion() {
  if (Object.keys(verbs).length === 0) return;

  answerVisible = false;
  answerDisplay.classList.add("hidden");
  nextButton.classList.add("hidden");
  clickText.classList.remove("hidden");

  const selectedVerb = verbSelect.value;
  const verbName = selectedVerb === "random"
    ? randomItem(Object.keys(verbs))
    : selectedVerb;

  const verbData = verbs[verbName];
  const allGroups = [...questionTypes, ...extraQuestions];
  const questionGroup = randomItem(allGroups);

  verbDisplay.textContent = verbName;

  if (extraQuestions.some(item => item.key === questionGroup.key)) {
    questionDisplay.textContent = questionGroup.label;
    currentAnswer = verbData.extra[questionGroup.key];
    englishDisplay.textContent = getEnglishStructure(questionGroup.key, 0);
  } else {
    const personIndex = Math.floor(Math.random() * persons.length);
    const person = persons[personIndex];

    questionDisplay.textContent = questionGroup.label + ": " + person;
    currentAnswer = verbData[questionGroup.key][person];
    englishDisplay.textContent = getEnglishStructure(questionGroup.key, personIndex);
  }

  answerDisplay.textContent = currentAnswer;
}

function showAnswer() {
  if (answerVisible || !currentAnswer) return;
  answerVisible = true;
  clickText.classList.add("hidden");
  answerDisplay.classList.remove("hidden");
  nextButton.classList.remove("hidden");
}

fileInput.addEventListener("change", async () => {
  const file = fileInput.files && fileInput.files[0];
  if (!file) return;

  try {
    const text = await file.text();
    const imported = parseVerbText(text);
    saveVerbs(imported);
    verbs = imported;
    populateVerbSelect();
    updateDataStatus("Imported from " + file.name + ".");
    generateQuestion();
  } catch (error) {
    dataStatus.textContent = "Import failed: " + error.message;
  }

  fileInput.value = "";
});

answerBox.addEventListener("click", showAnswer);
nextButton.addEventListener("click", generateQuestion);
verbSelect.addEventListener("change", generateQuestion);

clearDataButton.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  verbs = {};
  populateVerbSelect();
  currentAnswer = "";
  answerVisible = false;
  verbDisplay.textContent = "Import verb data to begin";
  questionDisplay.textContent = "";
  englishDisplay.textContent = "";
  answerDisplay.textContent = "";
  answerDisplay.classList.add("hidden");
  clickText.classList.remove("hidden");
  nextButton.classList.add("hidden");
  updateDataStatus("Saved verb data cleared.");
});

verbs = loadSavedVerbs();
populateVerbSelect();

if (Object.keys(verbs).length > 0) {
  updateDataStatus("Loaded from Local Storage.");
  generateQuestion();
}
</script>
</body>
</html>
  
