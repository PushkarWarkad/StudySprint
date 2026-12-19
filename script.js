// ==========================================
// STUDYSPRINT - SMART STUDY PLANNER
// ==========================================

const WEEKLY_GOAL_MINUTES = 600;

const SUBJECTS = [
    "Physics",
    "Chemistry",
    "Mathematics",
    "Computer Science",
    "English"
];

// ==========================================
// LOAD SAVED DATA
// ==========================================

let sessions = [];

try {
    sessions = JSON.parse(
        localStorage.getItem("studySessions") || "[]"
    );

    if (!Array.isArray(sessions)) {
        sessions = [];
    }
} catch (error) {
    sessions = [];
}

let editingIndex = null;

// ==========================================
// GET ELEMENTS
// ==========================================

const studyForm = document.getElementById("studyForm");
const studyDate = document.getElementById("studyDate");
const subjectInput = document.getElementById("subject");
const minutesInput = document.getElementById("minutes");
const confidenceInput = document.getElementById("confidence");

const submitButton = studyForm
    ? studyForm.querySelector('button[type="submit"]')
    : null;

// ==========================================
// DATE FUNCTIONS
// ==========================================

function getToday() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function isValidDate(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }

    const parsed = new Date(date + "T00:00:00");

    return (
        !isNaN(parsed.getTime()) &&
        parsed.getFullYear() === Number(date.slice(0, 4)) &&
        parsed.getMonth() + 1 === Number(date.slice(5, 7)) &&
        parsed.getDate() === Number(date.slice(8, 10)) &&
        date <= getToday()
    );
}

if (studyDate) {
    studyDate.value = getToday();
    studyDate.max = getToday();
}

// ==========================================
// SAVE DATA
// ==========================================

function saveSessions() {
    localStorage.setItem(
        "studySessions",
        JSON.stringify(sessions)
    );
}

// ==========================================
// WEEK START
// ==========================================

function getWeekStart() {
    const today = new Date();

    const day = today.getDay();
    const difference = day === 0 ? -6 : 1 - day;

    today.setDate(today.getDate() + difference);
    today.setHours(0, 0, 0, 0);

    return today;
}

// ==========================================
// STUDY STREAK
// ==========================================

function calculateStreak() {
    const dates = [...new Set(
        sessions.map(session => session.date)
    )].sort().reverse();

    if (dates.length === 0) return 0;

    const today = new Date(getToday() + "T00:00:00");
    const latest = new Date(dates[0] + "T00:00:00");

    const difference = Math.round(
        (today - latest) / 86400000
    );

    if (difference > 1 || difference < 0) {
        return 0;
    }

    let streak = 0;
    let expected = new Date(latest);

    for (const date of dates) {
        const year = expected.getFullYear();
        const month = String(expected.getMonth() + 1).padStart(2, "0");
        const day = String(expected.getDate()).padStart(2, "0");

        const expectedDate = `${year}-${month}-${day}`;

        if (date === expectedDate) {
            streak++;
            expected.setDate(expected.getDate() - 1);
        } else {
            break;
        }
    }

    return streak;
}

// ==========================================
// DASHBOARD UPDATE
// ==========================================

function updateDashboard() {

    const totalMinutes = sessions.reduce(
        (total, session) => total + Number(session.minutes),
        0
    );

    const totalHours = totalMinutes / 60;

    const weekStart = getWeekStart();

    const weeklyMinutes = sessions
        .filter(session => {
            const date = new Date(session.date + "T00:00:00");
            return date >= weekStart;
        })
        .reduce(
            (total, session) => total + Number(session.minutes),
            0
        );

    const stats = document.querySelectorAll(".stat-card h2");

    if (stats.length >= 1) {
        stats[0].textContent = totalHours.toFixed(2) + " hrs";
    }

    if (stats.length >= 2) {
        stats[1].textContent = sessions.length;
    }

    if (stats.length >= 3) {
        stats[2].textContent = calculateStreak() + " Days";
    }

    if (stats.length >= 4) {
        stats[3].textContent = "10 hrs";
    }

    // Weekly progress

    const percentage = Math.min(
        (weeklyMinutes / WEEKLY_GOAL_MINUTES) * 100,
        100
    );

    const progressFill = document.querySelector(".progress-fill");
    const progressInfo = document.querySelectorAll(".progress-info span");

    if (progressFill) {
        progressFill.style.width = percentage + "%";
    }

    if (progressInfo.length >= 2) {
        progressInfo[0].textContent =
            (weeklyMinutes / 60).toFixed(1) + " hours completed";

        progressInfo[1].textContent =
            Math.round(percentage) + "%";
    }

    updateHistory();
    updateAnalytics();
}

// ==========================================
// CANCEL EDIT BUTTON
// ==========================================

let cancelButton = null;

if (studyForm && submitButton) {

    cancelButton = document.createElement("button");

    cancelButton.type = "button";
    cancelButton.textContent = "Cancel Edit";
    cancelButton.className = "session-btn";

    cancelButton.style.display = "none";
    cancelButton.style.marginTop = "12px";
    cancelButton.style.width = "100%";

    submitButton.insertAdjacentElement(
        "afterend",
        cancelButton
    );
}

// ==========================================
// RESET FORM
// ==========================================

function resetEditMode() {

    editingIndex = null;

    if (studyForm) {
        studyForm.reset();
    }

    if (studyDate) {
        studyDate.value = getToday();
        studyDate.max = getToday();
    }

    if (submitButton) {
        submitButton.textContent = "+ Save Study Session";
    }

    if (cancelButton) {
        cancelButton.style.display = "none";
    }
}

// ==========================================
// EDIT STUDY SESSION
// ==========================================

function editSession(index) {

    const session = sessions[index];

    if (!session || !studyForm) return;

    editingIndex = index;

    // Fill the existing form

    studyDate.value = session.date;
    subjectInput.value = session.subject;
    minutesInput.value = session.minutes;
    confidenceInput.value = String(session.confidence);

    // Change button text

    submitButton.textContent = "Update Study Session";

    // Show cancel button

    if (cancelButton) {
        cancelButton.style.display = "block";
    }

    // Scroll to form

    studyForm.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

    minutesInput.focus();
}

// Cancel editing

if (cancelButton) {
    cancelButton.addEventListener("click", function() {

        resetEditMode();

        alert("Edit cancelled.");
    });
}

// ==========================================
// DISPLAY STUDY HISTORY
// ==========================================

function updateHistory() {

    const history = document.querySelector(".empty-history");

    if (!history) return;

    history.innerHTML = "";

    if (sessions.length === 0) {
        history.textContent = "No study sessions yet.";
        return;
    }

    const heading = document.createElement("p");

    heading.textContent = "Your saved study sessions";

    history.appendChild(heading);

    [...sessions].reverse().slice(0, 10).forEach(
        (session, reverseIndex) => {

            const originalIndex = sessions.length - 1 - reverseIndex;

            const item = document.createElement("div");

            item.className = "session-item";

            const details = document.createElement("p");

            details.textContent =
                "📚 " + session.subject +
                " — " + session.minutes + " minutes" +
                " — " + session.date +
                " — Confidence: " + session.confidence + "/5";

            const actions = document.createElement("div");

            actions.className = "session-actions";

            const editButton = document.createElement("button");

            editButton.textContent = "Edit";
            editButton.className = "session-btn edit-btn";
            editButton.dataset.action = "edit";
            editButton.dataset.index = originalIndex;

            const deleteButton = document.createElement("button");

            deleteButton.textContent = "Delete";
            deleteButton.className = "session-btn delete-btn";
            deleteButton.dataset.action = "delete";
            deleteButton.dataset.index = originalIndex;

            actions.appendChild(editButton);
            actions.appendChild(deleteButton);

            item.appendChild(details);
            item.appendChild(actions);

            history.appendChild(item);
        }
    );
}

// ==========================================
// EDIT AND DELETE BUTTONS
// ==========================================

const historyContainer = document.querySelector(".empty-history");

if (historyContainer) {

    historyContainer.addEventListener("click", function(event) {

        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const index = Number(button.dataset.index);
        const action = button.dataset.action;

        if (
            !Number.isInteger(index) ||
            !sessions[index]
        ) {
            return;
        }

        // EDIT

        if (action === "edit") {

            editSession(index);

        }

        // DELETE

        if (action === "delete") {

            const confirmed = confirm(
                "Are you sure you want to delete this study session?"
            );

            if (confirmed) {

                sessions.splice(index, 1);

                saveSessions();

                if (editingIndex !== null) {
                    resetEditMode();
                }

                updateDashboard();

                alert("Study session deleted successfully!");
            }
        }
    });
}

// ==========================================
// SUBJECT ANALYTICS
// ==========================================

function updateAnalytics() {

    const chart = document.querySelector(".empty-chart");

    if (!chart) return;

    chart.innerHTML = "";

    if (sessions.length === 0) {

        chart.textContent =
            "Your study chart will appear here.";

        return;
    }

    const subjectTotals = {};

    sessions.forEach(session => {

        if (!subjectTotals[session.subject]) {
            subjectTotals[session.subject] = 0;
        }

        subjectTotals[session.subject] += Number(session.minutes);
    });

    const heading = document.createElement("h3");

    heading.textContent = "Subject-wise Study Time";

    chart.appendChild(heading);

    Object.entries(subjectTotals).forEach(
        ([subject, minutes]) => {

            const line = document.createElement("p");

            line.textContent =
                subject + ": " +
                (minutes / 60).toFixed(2) +
                " hours";

            chart.appendChild(line);
        }
    );
}

// ==========================================
// ADD OR UPDATE STUDY SESSION
// ==========================================

if (studyForm) {

    studyForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const date = studyDate.value;
        const subject = subjectInput.value;
        const minutes = minutesInput.value;
        const confidence = confidenceInput.value;

        // VALIDATION

        if (!date || !subject || !minutes || !confidence) {

            alert("Please fill in all fields.");

            return;
        }

        if (!isValidDate(date)) {

            alert("Please enter a valid study date.");

            return;
        }

        if (!SUBJECTS.includes(subject)) {

            alert("Please select a valid subject.");

            return;
        }

        if (
            !/^\d+$/.test(minutes) ||
            Number(minutes) <= 0
        ) {

            alert("Please enter valid study minutes.");

            return;
        }

        if (!/^[1-5]$/.test(confidence)) {

            alert("Please select confidence from 1 to 5.");

            return;
        }

        // CREATE SESSION OBJECT

        const updatedSession = {

            date: date,

            subject: subject,

            minutes: Number(minutes),

            confidence: Number(confidence)

        };

        // UPDATE EXISTING SESSION

        if (editingIndex !== null) {

            sessions[editingIndex] = updatedSession;

            saveSessions();

            resetEditMode();

            updateDashboard();

            alert("Study session updated successfully! 🎉");

        }

        // ADD NEW SESSION

        else {

            sessions.push(updatedSession);

            saveSessions();

            resetEditMode();

            updateDashboard();

            alert("Study session saved successfully! 🎉");

        }

    });
}

// ==========================================
// INITIAL DASHBOARD LOAD
// ==========================================

updateDashboard();
     

// ==========================================
// STUDYSPRINT - PHASE 5: STUDY REMINDERS
// ==========================================

const reminderTime = document.getElementById("reminderTime");
const enableReminder = document.getElementById("enableReminder");
const reminderStatus = document.getElementById("reminderStatus");

let reminderInterval = null;
let lastReminderDate = "";

// Restore saved reminder settings
const savedTime = localStorage.getItem("reminderTime");
const reminderEnabled = localStorage.getItem("reminderEnabled");

if (savedTime && reminderTime) {
    reminderTime.value = savedTime;
}

if (reminderEnabled === "true") {
    enableReminder.textContent = "Disable Reminder";
    reminderStatus.textContent =
        "Reminder enabled for " + savedTime;

    startStudyReminder();
}

// Enable / Disable reminder
if (enableReminder) {

    enableReminder.addEventListener("click", function () {

        if (localStorage.getItem("reminderEnabled") === "true") {

            localStorage.setItem("reminderEnabled", "false");

            clearInterval(reminderInterval);

            enableReminder.textContent = "Enable Reminder";
            reminderStatus.textContent =
                "Reminders are currently disabled.";

            alert("Reminder disabled.");

            return;
        }

        const selectedTime = reminderTime.value;

        if (!selectedTime) {
            alert("Please select a reminder time.");
            return;
        }

        localStorage.setItem("reminderTime", selectedTime);
        localStorage.setItem("reminderEnabled", "true");

        enableReminder.textContent = "Disable Reminder";

        reminderStatus.textContent =
            "Reminder enabled for " + selectedTime;

        lastReminderDate = "";

        startStudyReminder();

        alert("Study reminder enabled successfully!");
    });
}

// Check reminder every 10 seconds
function startStudyReminder() {

    clearInterval(reminderInterval);

    reminderInterval = setInterval(function () {

        if (localStorage.getItem("reminderEnabled") !== "true") {
            clearInterval(reminderInterval);
            return;
        }

        const selectedTime = localStorage.getItem("reminderTime");

        const now = new Date();

        const currentTime =
            String(now.getHours()).padStart(2, "0") +
            ":" +
            String(now.getMinutes()).padStart(2, "0");

        const today = getToday();

        if (
            currentTime === selectedTime &&
            lastReminderDate !== today
        ) {

            lastReminderDate = today;

            alert(
                "🔔 StudySprint Reminder!\n\n" +
                "It's time to study! Keep learning!"
            );

            reminderStatus.textContent =
                "Reminder completed for today.";
        }

    }, 10000);
}

// ==========================================
// PHASE 8 - STUDENT PROFILE & SETTINGS
// ==========================================

// Get profile form elements
const profileForm = document.getElementById("profileForm");
const studentName = document.getElementById("studentName");
const studentClass = document.getElementById("studentClass");
const dailyGoal = document.getElementById("dailyGoal");
const profileStatus = document.getElementById("profileStatus");

// Load saved profile
let studentProfile = JSON.parse(
    localStorage.getItem("studentProfile") || "{}"
);

// Update dashboard profile display
function updateProfileDisplay() {

    const name = studentProfile.name || "Student";

    const welcomeHeading = document.querySelector(".welcome h1");
    const profileIcon = document.querySelector(".header .profile");

    if (welcomeHeading) {
        welcomeHeading.textContent = "Hello, " + name + "! 👋";
    }

    if (profileIcon) {
        profileIcon.textContent = name.charAt(0).toUpperCase();
    }
}

// Fill form with saved details
if (studentProfile.name) {
    studentName.value = studentProfile.name;
}

if (studentProfile.studentClass) {
    studentClass.value = studentProfile.studentClass;
}

if (studentProfile.dailyGoal) {
    dailyGoal.value = studentProfile.dailyGoal;
}

// Display saved name
updateProfileDisplay();

// Save profile when submitted
if (profileForm) {

    profileForm.addEventListener("submit", function(event) {

        event.preventDefault();

        studentProfile = {
            name: studentName.value.trim(),
            studentClass: studentClass.value.trim(),
            dailyGoal: Number(dailyGoal.value)
        };

        if (!studentProfile.name || studentProfile.dailyGoal <= 0) {
            profileStatus.textContent =
                "Please enter valid profile details.";
            return;
        }

        // Save profile in browser storage
        localStorage.setItem(
            "studentProfile",
            JSON.stringify(studentProfile)
        );

        // Update dashboard
        updateProfileDisplay();

        profileStatus.textContent =
            "Profile saved successfully! ✓";

    });

}

// END OF PHASE 8

// ==========================================
// PHASE 8 - DAILY GOAL DASHBOARD DISPLAY
// ==========================================

function updateDailyGoalDisplay() {

    const goalDisplay = document.getElementById("dailyGoalDisplay");

    const savedProfile = JSON.parse(
        localStorage.getItem("studentProfile") || "{}"
    );

    if (goalDisplay) {

        const goal = Number(savedProfile.dailyGoal);

        if (goal > 0) {
            goalDisplay.textContent =
                "🎯 Daily Study Goal: " + goal + " minutes (" +
                (goal / 60).toFixed(1) + " hours)";
        } else {
            goalDisplay.textContent = "🎯 Daily Study Goal: Not set";
        }
    }
}

// Display saved daily goal
updateDailyGoalDisplay();

// Update after profile is saved
const profileFormForGoal =
    document.getElementById("profileForm");

if (profileFormForGoal) {
    profileFormForGoal.addEventListener(
        "submit",
        updateDailyGoalDisplay
    );
}

// END PHASE 8

// ==========================================
// PHASE 10 - SERVICE WORKER REGISTRATION
// ==========================================

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker
            .register("./service-worker.js")
            .then(() => {
                console.log("StudySprint offline support enabled!");
            })
            .catch((error) => {
                console.error("Service Worker registration failed:", error);
            });
    });
}

