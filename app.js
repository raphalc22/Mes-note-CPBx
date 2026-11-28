// ============================================================
// Données
// ============================================================
const STORAGE_KEY = "gradesApp";

const defaultSubjects = [
    { name: "Maths",    weight: 5, grades: [], average: null },
    { name: "Français", weight: 3, grades: [], average: null },
    { name: "Anglais",  weight: 4, grades: [], average: null }
];

// lire les données sauvegardées
function loadData() {
    try {
        const text = localStorage.getItem(STORAGE_KEY);
        if (text !== null) {
            const data = JSON.parse(text);
            if (Array.isArray(data)) {
                return data;
            }
        }
    } catch (error) {
        // données corrompues : on retombe sur la valeur de repli
    }
    return structuredClone(defaultSubjects);
}

// sauvegarder les données
function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(subjects));
}

let subjects = loadData();
let editing = null;   // null = mode ajout ; sinon { subject, index }

// ============================================================
// Éléments du DOM
// ============================================================
const undoButton = document.getElementById("undo-button");
const addButton = document.getElementById("add-button");
const addSubjectButton = document.getElementById("add-subjects");
const gradeDialog = document.getElementById("grade-dialog");
const openFormButton = document.getElementById("open-form");

// ============================================================
// Calculs
// ============================================================

// moyenne pondérée (chaque note est ramenée sur 20)
function calculateAverage(grades) {
    let sum = 0;
    let div = 0;

    for (const grade of grades) {
        const value20 = (grade.value * 20) / grade.scale;
        sum += value20 * grade.weight;
        div += grade.weight;
    }

    if (div === 0) {
        return null;
    }
    return sum / div;
}

// moyenne de chaque matière
function calculateSubjectsAverages() {
    for (const subject of subjects) {
        subject.average = calculateAverage(subject.grades);
    }
}

// moyenne générale (les matières sans note sont ignorées)
function overallAverage() {
    const grades = [];
    for (const subject of subjects) {
        if (subject.average !== null) {
            grades.push({ value: subject.average, weight: subject.weight, scale: 20 });
        }
    }
    return calculateAverage(grades);
}

// ============================================================
// Affichage
// ============================================================

// classe CSS selon la moyenne (à styliser : .good / .low)
function averageClass(average) {
    if (average === null) return "";
    return average >= 10 ? "good" : "low";
}

// liste des notes d'une matière
function renderGrades(subject) {
    const ul = document.createElement("ul");

    if (subject.grades.length === 0) {
        const li = document.createElement("li");
        li.className = "grade grade-empty";
        li.textContent = "Aucune note";
        ul.appendChild(li);
        return ul;
    }

    subject.grades.forEach(function (grade, index) {
        const li = document.createElement("li");
        li.className = "grade";

        // ligne du haut : nom + coefficient à gauche, valeur à droite
        const info = document.createElement("div");
        info.className = "grade-info";

        const text = document.createElement("div");
        text.className = "grade-text";

        const nameSpan = document.createElement("span");
        nameSpan.className = "grade-name";
        nameSpan.textContent = grade.name;

        const coefSpan = document.createElement("span");
        coefSpan.className = "grade-coef";
        coefSpan.textContent = `coefficient ${grade.weight}`;

        text.append(nameSpan, coefSpan);

        const valueSpan = document.createElement("span");
        valueSpan.className = "grade-value " + averageClass((grade.value * 20) / grade.scale);
        valueSpan.textContent = `${grade.value} / ${grade.scale}`;

        info.append(text, valueSpan);

        // ligne du bas : les deux boutons
        const actions = document.createElement("div");
        actions.className = "grade-actions";

        const modifyButton = document.createElement("button");
        modifyButton.className = "btn-small btn-edit";
        modifyButton.textContent = "Modifier";
        modifyButton.addEventListener("click", function () {
            startEdit(subject, index);
        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "btn-small btn-delete";
        deleteButton.textContent = "Supprimer";
        deleteButton.addEventListener("click", function () {
            deleteGrade(subject, index);
        });

        actions.append(modifyButton, deleteButton);
        li.append(info, actions);
        ul.appendChild(li);
    });

    return ul;
}

// liste des matières
function renderSubjects() {
    calculateSubjectsAverages();
    const list = document.getElementById("subjects-list");
    list.innerHTML = "";

    for (const subject of subjects) {
        const li = document.createElement("li");
        li.className = "subject";

        const header = document.createElement("div");
        header.className = "subject-header";

        // à gauche : nom + coefficient en petit dessous
        const text = document.createElement("div");
        text.className = "subject-text";

        const nameSpan = document.createElement("span");
        nameSpan.className = "subject-name";
        nameSpan.textContent = subject.name;

        const coefSpan = document.createElement("span");
        coefSpan.className = "subject-coef";
        coefSpan.textContent = `coefficient ${subject.weight}`;

        text.append(nameSpan, coefSpan);

        const avgSpan = document.createElement("span");
        avgSpan.className = "subject-avg " + averageClass(subject.average);
        avgSpan.textContent = subject.average === null
            ? "—"
            : subject.average.toFixed(2) + " / 20";

        const deleteButton = document.createElement("button");
        deleteButton.className = "btn-small btn-delete";
        deleteButton.textContent = "Supprimer";
        deleteButton.addEventListener("click", function () {
            deleteSubject(subject.name);
        });

        header.append(text, avgSpan, deleteButton);
        li.append(header, renderGrades(subject));
        list.appendChild(li);
    }
}

// moyenne générale
function renderOverall() {
    const overallElement = document.getElementById("overall");
    const average = overallAverage();

    if (average !== null) {
        overallElement.textContent = average.toFixed(2) + " / 20";
    } else {
        overallElement.textContent = "—";
    }
}

// liste déroulante du formulaire (garde la matière choisie)
function renderSubjectSelect() {
    const select = document.getElementById("subject-select");
    const previous = select.value;
    select.innerHTML = "";

    for (const subject of subjects) {
        const option = document.createElement("option");
        option.value = subject.name;
        option.textContent = subject.name;
        select.appendChild(option);
    }

    if (subjects.some((s) => s.name === previous)) {
        select.value = previous;
    }
}

// sauvegarde + réaffichage
function refresh() {
    saveData();
    renderSubjects();
    renderOverall();
}

// ============================================================
// Actions
// ============================================================

// ajouter une note à la bonne matière
function addGrade(subjectName, grade) {
    const subject = subjects.find((s) => s.name === subjectName);
    if (subject === undefined) return;
    subject.grades.push(grade);
}

// supprimer une note
function deleteGrade(subject, gradeIndex) {
    if (editing !== null) {
        alert("Termine ou annule la modification d'abord.");
        return;
    }
    subject.grades.splice(gradeIndex, 1);
    refresh();
}

// supprimer une matière
function deleteSubject(subjectName) {
    if (editing !== null) {
        alert("Termine ou annule la modification d'abord.");
        return;
    }
    if (!confirm("Voulez-vous vraiment supprimer cette matière ?")) return;

    const index = subjects.findIndex((s) => s.name === subjectName);
    if (index !== -1) {
        subjects.splice(index, 1);
        renderSubjectSelect();
        refresh();
    }
}

// commencer la modification d'une note
function startEdit(subject, gradeIndex) {
    const grade = subject.grades[gradeIndex];

    const select = document.getElementById("subject-select");
    select.value = subject.name;
    select.disabled = true;

    document.getElementById("grade-name").value = grade.name;
    document.getElementById("grade-value").value = grade.value;
    document.getElementById("grade-scale").value = grade.scale;
    document.getElementById("grade-weight").value = grade.weight;
    document.getElementById("add-button").textContent = "Modifier";
    document.getElementById("grade-texte").textContent = "Modifier la note";

    editing = { subject: subject, index: gradeIndex };

    // ouvre la fenêtre du formulaire (si elle n'est pas déjà ouverte)
    if (!gradeDialog.open) {
        gradeDialog.showModal();
    }
}

// réinitialiser le formulaire de note et fermer la fenêtre
function resetForm() {
    document.getElementById("subject-select").disabled = false;
    document.getElementById("grade-name").value = "";
    document.getElementById("grade-value").value = "0";
    document.getElementById("grade-scale").value = "20";
    document.getElementById("grade-weight").value = "1";
    document.getElementById("add-button").textContent = "Ajouter";
    document.getElementById("grade-texte").textContent = "Ajouter une note";

    // editing doit être remis à null AVANT close(), pour éviter une boucle
    editing = null;

    if (gradeDialog.open) {
        gradeDialog.close();
    }
}

// ============================================================
// Événements
// ============================================================

// bouton « + » : ouvre le formulaire d'ajout
openFormButton.addEventListener("click", function () {
    gradeDialog.showModal();
});

// fermeture de la fenêtre (Échap, retour Android...) : on quitte le mode édition
gradeDialog.addEventListener("close", function () {
    if (editing !== null) {
        resetForm();
    }
});

// bouton Annuler (toujours visible dans le formulaire) : vide et ferme
undoButton.addEventListener("click", function () {
    resetForm();
});

// bouton Ajouter / Modifier une note
addButton.addEventListener("click", function () {
    const subjectName = document.getElementById("subject-select").value;
    const valueText = document.getElementById("grade-value").value;
    const grade = {
        name: document.getElementById("grade-name").value.trim(),
        value: Number(valueText),
        scale: Number(document.getElementById("grade-scale").value),
        weight: Number(document.getElementById("grade-weight").value)
    };

    const isValid =
        subjectName !== "" &&
        grade.name !== "" &&
        valueText !== "" &&
        grade.scale > 0 &&
        grade.value >= 0 &&
        grade.value <= grade.scale &&
        grade.weight > 0;

    if (!isValid) {
        alert("Vérifie les champs : nom rempli, note entre 0 et le barème, barème et coefficient supérieurs à 0.");
        return;
    }

    if (editing === null) {
        addGrade(subjectName, grade);
    } else {
        editing.subject.grades[editing.index] = grade;
    }

    resetForm();
    refresh();
});

// bouton Ajouter une matière
addSubjectButton.addEventListener("click", function () {
    const subjectName = document.getElementById("subject-name").value.trim();
    const subjectWeight = Number(document.getElementById("subject-weight").value);
    const exists = subjects.some((s) => s.name.toLowerCase() === subjectName.toLowerCase());

    if (subjectName === "" || !(subjectWeight > 0)) {
        alert("Entre un nom et un coefficient supérieur à 0.");
        return;
    }
    if (exists) {
        alert("Cette matière existe déjà.");
        return;
    }

    subjects.push({
        name: subjectName,
        weight: subjectWeight,
        grades: [],
        average: null
    });

    document.getElementById("subject-name").value = "";
    document.getElementById("subject-weight").value = "1";
    renderSubjectSelect();
    refresh();
});

// ============================================================
// Démarrage
// ============================================================
renderSubjectSelect();
refresh();
