// tableau qui stoque les notes et les coeficients de chaque matieres
const defaultSubjects = [
    {
        name: "Maths",
        weight: 5,
        grades: [
            
        ],
        average: null
    },
    {
        name: "Français",
        weight: 3,
        grades: [
            
        ],
        average: null
    },
    {
        name: "Anglais",
        weight: 4,
        grades: [

        ],
        average: null
    }
];
//lire les données sauvegardées
function loadData() {
    try {
        const text = localStorage.getItem("gradesApp");
        if (text !== null) {
            const data = JSON.parse(text);
            if (Array.isArray(data)){
                return data;
            }
        }
    } catch (error) {
        // données corrompues : on retombe sur la valeur de repli
    }
    return structuredClone(defaultSubjects);   // atteint si rien n'est sauvegardé OU en cas d'erreur
}
let subjects = loadData()
let editing = null
const undoButton = document.getElementById("undo-button");
undoButton.addEventListener("click", function(){
    resetForm();
})

//sauvegarder les données 
function saveData(){
    const text  = JSON.stringify(subjects);
    localStorage.setItem("gradesApp", text); 
}

// calcule d'un moyenne ponderé
function calculateAverage(grades) {
    let sum = 0;
    let div = 0;
    
    for (const n of grades) {
        const value20 = (n.value*20)/n.scale
        sum += value20 * n.weight;
        div += n.weight;
    }

    let average = sum / div;
    if (div === 0) {
        average = null;
    }
    return average;
}

// calcule de la moyenne de chaque matieres 
function calculateSubjectsAverages() {
    for (const subject of subjects) {
        const average = calculateAverage(subject.grades);
        subject.average = average;

    }
}
calculateSubjectsAverages();


// calcule de la moyenne general
function overallAverage() {
    const grades = [];
    for (const subject of subjects) {
        if (subject.average !== null) {
            grades.push({ value: subject.average, weight: subject.weight, scale: 20 });
        }
    }
    return calculateAverage(grades);
}


//* affichage des notes et de la moyenne de chaque matiere

function renderGrades(subject) {
    const ul = document.createElement("ul");
    if (subject.grades.length === 0) {
        const li = document.createElement("li");
        li.textContent = "Aucune note";
        ul.appendChild(li);
        return ul;
    }

    subject.grades.forEach(function (grade, index) {
        const li = document.createElement("li");
        li.textContent = `${grade.name} (coef ${grade.weight}): ${grade.value} / ${grade.scale}`;

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "x";
        deleteButton.addEventListener("click", function () {
            deleteGrade(subject, index);
        });
        const modifyButton = document.createElement("button");
        modifyButton.textContent = "✎";
        modifyButton.addEventListener("click", function () {
            startEdit(subject, index);
        });
        li.appendChild(modifyButton);
        li.appendChild(deleteButton);
        ul.appendChild(li);
    });

    return ul;
}

function renderSubjects() {
    calculateSubjectsAverages()
    const list = document.getElementById("subjects-list");

    list.innerHTML = "";   // vide la liste avant de la remplir

    for (const subject of subjects) {
        const li = document.createElement("li");
        
        // affichage de la moyenne
        if (subject.average===null){
            li.textContent = `${subject.name} (coef ${subject.weight}):`;
        } else{
            li.textContent = `${subject.name} (coef ${subject.weight}): ${subject.average.toFixed(2)} / 20`;
        };
        const ul = renderGrades(subject);

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "supprimer la matiere";
        deleteButton.addEventListener("click", function () {
            deleteSubject(subject.name);
        });

        li.appendChild(deleteButton);
        li.appendChild(ul);

        list.appendChild(li);
    };
};
renderSubjects();
//*

// affichage de la moyenne general
function renderOverall() {
    const overallElement = document.getElementById("overall");
    const average = overallAverage(subjects);
    if (average !== null) {
        overallElement.textContent = average.toFixed(2) + " / 20";
    }else{
        overallElement.textContent = ""
    }
}
renderOverall();

//ajouter une note a la bonne matiere
function addGrade(subject_name,grade){
    const subject = subjects.find((u) => u.name === subject_name);
    if (subject === undefined) return;
    subject.grades.push(grade);
}

//supprimer une matiere
function deleteSubject(subjectName){
    if (editing !== null){
        return;
    }
    
    if (!confirm("Voulez-vous vraiment supprimer cette matière ?")) return;
        const index = subjects.findIndex((s) => s.name === subjectName)
        if (index !== -1){
        subjects.splice(index,1);
        calculateSubjectsAverages();
        refresh();
        renderSubjectSelect();
    }
}

//mofifier une note
function startEdit(subject, gradeIndex){
    const grade = subject.grades[gradeIndex];
    document.getElementById("subject-select").value = subject.name
    document.getElementById("subject-select").disabled = true
    document.getElementById("grade-name").value = grade.name;
    document.getElementById("grade-value").value = grade.value;
    document.getElementById("grade-scale").value = grade.scale;
    document.getElementById("grade-weight").value = grade.weight;
    document.getElementById("add-button").textContent = "Modifier";
    document.getElementById("grade-texte").textContent = "Modifier la note"
    editing = { subject: subject, index: gradeIndex };

    undoButton.hidden = false
}

//supprimer une note
function deleteGrade(subject, gradeIndex) {
    if (editing !== null){
        return;
    }
    subject.grades.splice(gradeIndex, 1);
    calculateSubjectsAverages();
    refresh();
}

//ajouter chaque matiere dans la liste deroulante du formulaire
function renderSubjectSelect(){
    const select = document.getElementById("subject-select");
    select.innerHTML = "";   // on vide avant de remplir
    for (const subject of subjects) {
        const option = document.createElement("option");
        option.value = subject.name;
        option.textContent = subject.name;
        select.appendChild(option);
    }
}

renderSubjectSelect();


//boutton pour ajouter une note 
const addButton = document.getElementById("add-button");

addButton.addEventListener("click", function () {
    const subject = document.getElementById("subject-select").value;
    const grade = {name:document.getElementById("grade-name").value, 
                    value: Number(document.getElementById("grade-value").value),
                    scale: Number(document.getElementById("grade-scale").value),
                    weight: Number(document.getElementById("grade-weight").value)
                }
    
    if (subject !== "" 
        && grade.name !=="" 
        && grade.value>=0 
        && grade.value<=grade.scale 
        && grade.scale > 0 
        && grade.weight>0
        && document.getElementById("grade-value").value !== ""){
        
        if (editing === null){
            addGrade(subject,grade);
            
        }else{
            editing.subject.grades[editing.index] = grade;
            resetForm();
            
        }
        refresh();
        // on vide les champs à la fin
        resetForm()
    }
    
})

//ajouter une matiere
const addSubjectButton = document.getElementById("add-subjects");

addSubjectButton.addEventListener("click", function(){

    const subjectName = document.getElementById("subject-name").value.trim();
    const subjectWeight = Number(document.getElementById("subject-weight").value); 
    const exists = subjects.some((s) => s.name.toLowerCase() === subjectName.toLowerCase());
    if (subjectName !== "" 
        && subjectWeight>=0 
        && !exists){
        subjects.push({
            name: subjectName,
            weight: subjectWeight,
            grades: [],
            average: null
        })
        renderSubjectSelect()
        refresh();
        // on vide les champs à la fin
        document.getElementById("subject-name").value = ""
        document.getElementById("subject-weight").value = 1
    }
})
//rafraichire
function refresh() {
    saveData();
    renderSubjects();
    renderOverall();
}


//reinitialiser le formulair
function resetForm(){
    document.getElementById("subject-select").disabled = false;
    document.getElementById("grade-name").value = "";
    document.getElementById("grade-value").value = "0";
    document.getElementById("grade-scale").value = "20";
    document.getElementById("grade-weight").value = "1";
    document.getElementById("add-button").textContent = "Ajouter";
    document.getElementById("grade-texte").textContent = "Ajouter une note"
    undoButton.hidden = true

    editing = null;
}