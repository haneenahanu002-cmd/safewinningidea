// Import Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-analytics.js";
import { 
    getFirestore, 
    collection, 
    addDoc, 
    getDocs, 
    deleteDoc, 
    doc, 
    updateDoc,
    query,
    orderBy 
} from "https://www.gstatic.com/firebasejs/12.9.0/firebase-firestore.js";

// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDt0HMYUKPqUBA0rkg30AWaVjhL9uS28bQ",
    authDomain: "safe-winning-idea.firebaseapp.com",
    projectId: "safe-winning-idea",
    storageBucket: "safe-winning-idea.firebasestorage.app",
    messagingSenderId: "783478086196",
    appId: "1:783478086196:web:3f935be3b8e771a55c4861",
    measurementId: "G-196LPRE4WN"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);

// DOM Elements
const addSubjectBtn = document.getElementById('addSubjectBtn');
const subjectName = document.getElementById('subjectName');
const examDate = document.getElementById('examDate');
const hoursPerDay = document.getElementById('hoursPerDay');
const subjectsList = document.getElementById('subjectsList');
const timetable = document.getElementById('timetable');
const dailyTasks = document.getElementById('dailyTasks');
const editModal = document.getElementById('editModal');
const closeModal = document.querySelector('.close');
const saveEditBtn = document.getElementById('saveEditBtn');

// Global variables
let subjects = [];
let currentEditId = null;
let dailyTasksData = [];

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    loadSubjects();
    loadDailyTasks();
    setMinDate();
});

// Set minimum date to today
function setMinDate() {
    const today = new Date().toISOString().split('T')[0];
    examDate.min = today;
    document.getElementById('editExamDate').min = today;
}

// Add Subject
addSubjectBtn.addEventListener('click', async () => {
    const name = subjectName.value.trim();
    const date = examDate.value;
    const hours = parseInt(hoursPerDay.value);

    if (!name || !date || !hours) {
        alert('Please fill all fields!');
        return;
    }

    if (new Date(date) < new Date()) {
        alert('Exam date must be in the future!');
        return;
    }

    try {
        const subject = {
            name: name,
            examDate: date,
            hoursPerDay: hours,
            createdAt: new Date().toISOString()
        };

        await addDoc(collection(db, "subjects"), subject);
        
        // Clear form
        subjectName.value = '';
        examDate.value = '';
        hoursPerDay.value = '2';

        // Reload subjects
        loadSubjects();
        
        alert('Subject added successfully!');
    } catch (error) {
        console.error("Error adding subject: ", error);
        alert('Error adding subject. Please try again.');
    }
});

// Load Subjects
async function loadSubjects() {
    try {
        const querySnapshot = await getDocs(query(collection(db, "subjects"), orderBy("examDate")));
        subjects = [];
        
        querySnapshot.forEach((doc) => {
            subjects.push({
                id: doc.id,
                ...doc.data()
            });
        });

        displaySubjects();
        generateTimetable();
        generateDailyTasks();
        updateDashboard();
    } catch (error) {
        console.error("Error loading subjects: ", error);
    }
}

// Display Subjects
function displaySubjects() {
    if (subjects.length === 0) {
        subjectsList.innerHTML = '<p class="empty-state">No subjects added yet. Add your first subject above!</p>';
        return;
    }

    subjectsList.innerHTML = subjects.map(subject => {
        const daysLeft = calculateDaysLeft(subject.examDate);
        return `
            <div class="subject-card">
                <h3>${subject.name}</h3>
                <div class="subject-info">
                    <p>📅 Exam Date: ${formatDate(subject.examDate)}</p>
                    <p>⏰ Study Hours/Day: ${subject.hoursPerDay}h</p>
                    <p>📊 Days Left: ${daysLeft} days</p>
                </div>
                <div class="subject-actions">
                    <button class="btn btn-edit" onclick="editSubject('${subject.id}')">Edit</button>
                    <button class="btn btn-danger" onclick="deleteSubject('${subject.id}')">Delete</button>
                </div>
            </div>
        `;
    }).join('');
}

// Calculate days left
function calculateDaysLeft(examDate) {
    const today = new Date();
    const exam = new Date(examDate);
    const diffTime = exam - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= 0 ? diffDays : 0;
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

// Edit Subject
window.editSubject = function(id) {
    const subject = subjects.find(s => s.id === id);
    if (!subject) return;

    currentEditId = id;
    document.getElementById('editSubjectName').value = subject.name;
    document.getElementById('editExamDate').value = subject.examDate;
    document.getElementById('editHoursPerDay').value = subject.hoursPerDay;
    
    editModal.style.display = 'block';
};

// Save Edit
saveEditBtn.addEventListener('click', async () => {
    const name = document.getElementById('editSubjectName').value.trim();
    const date = document.getElementById('editExamDate').value;
    const hours = parseInt(document.getElementById('editHoursPerDay').value);

    if (!name || !date || !hours) {
        alert('Please fill all fields!');
        return;
    }

    try {
        await updateDoc(doc(db, "subjects", currentEditId), {
            name: name,
            examDate: date,
            hoursPerDay: hours
        });

        editModal.style.display = 'none';
        loadSubjects();
        alert('Subject updated successfully!');
    } catch (error) {
        console.error("Error updating subject: ", error);
        alert('Error updating subject. Please try again.');
    }
});

// Delete Subject
window.deleteSubject = async function(id) {
    if (!confirm('Are you sure you want to delete this subject?')) return;

    try {
        await deleteDoc(doc(db, "subjects", id));
        loadSubjects();
        alert('Subject deleted successfully!');
    } catch (error) {
        console.error("Error deleting subject: ", error);
        alert('Error deleting subject. Please try again.');
    }
};

// Close modal
closeModal.addEventListener('click', () => {
    editModal.style.display = 'none';
});

window.addEventListener('click', (e) => {
    if (e.target === editModal) {
        editModal.style.display = 'none';
    }
});

// Generate Timetable
function generateTimetable() {
    if (subjects.length === 0) {
        timetable.innerHTML = '<p class="empty-state">Add subjects to generate your study timetable</p>';
        return;
    }

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const today = new Date().getDay();
    const sortedDays = [...days.slice(today === 0 ? 6 : today - 1), ...days.slice(0, today === 0 ? 6 : today - 1)];

    // Sort subjects by exam date (nearest first)
    const sortedSubjects = [...subjects].sort((a, b) => new Date(a.examDate) - new Date(b.examDate));

    let timetableHTML = '<div class="timetable-grid">';

    sortedDays.forEach((day, dayIndex) => {
        const isToday = dayIndex === 0;
        timetableHTML += `<div class="day-column ${isToday ? 'today' : ''}">
            <h4>${day} ${isToday ? '(Today)' : ''}</h4>`;
        
        // Distribute subjects across the week
        let currentTime = 8; // Start at 8 AM
        
        sortedSubjects.forEach((subject, subIndex) => {
            // Assign subjects to different days in rotation
            if (subIndex % 7 === dayIndex || sortedSubjects.length <= 3) {
                const daysLeft = calculateDaysLeft(subject.examDate);
                const urgencyClass = daysLeft <= 7 ? 'urgent' : daysLeft <= 14 ? 'moderate' : '';
                
                const endTime = currentTime + subject.hoursPerDay;
                const timeSlot = formatTimeSlot(currentTime, endTime);
                
                timetableHTML += `
                    <div class="time-slot ${urgencyClass}">
                        <strong>${subject.name}</strong>
                        <span>${timeSlot}</span>
                        <small>${subject.hoursPerDay}h | ${daysLeft} days left</small>
                    </div>
                `;
                
                currentTime = endTime + 0.5; // Add 30 min break
            }
        });
        
        if (currentTime === 8) {
            timetableHTML += '<p class="no-tasks">Rest day or review</p>';
        }
        
        timetableHTML += '</div>';
    });

    timetableHTML += '</div>';
    timetable.innerHTML = timetableHTML;
}

// Format time slot
function formatTimeSlot(startHour, endHour) {
    const formatHour = (hour) => {
        const h = Math.floor(hour);
        const m = (hour % 1) * 60;
        const displayHour = h > 12 ? h - 12 : h === 0 ? 12 : h;
        const period = h >= 12 ? 'PM' : 'AM';
        return `${displayHour}:${m.toString().padStart(2, '0')} ${period}`;
    };
    
    return `${formatHour(startHour)} - ${formatHour(endHour)}`;
}

// Generate Daily Tasks
function generateDailyTasks() {
    if (subjects.length === 0) {
        dailyTasks.innerHTML = '<p class="empty-state">No tasks for today</p>';
        return;
    }

    // Sort subjects by exam date (urgent first)
    const sortedSubjects = [...subjects].sort((a, b) => new Date(a.examDate) - new Date(b.examDate));

    let tasksHTML = '';
    let currentTime = 8; // Start at 8 AM
    
    sortedSubjects.forEach((subject, index) => {
        const endTime = currentTime + subject.hoursPerDay;
        const timeSlot = formatTimeSlot(currentTime, endTime);
        const taskId = `task-${subject.id}`;
        const isCompleted = dailyTasksData.includes(subject.id);
        const daysLeft = calculateDaysLeft(subject.examDate);
        const urgencyEmoji = daysLeft <= 7 ? '🔴' : daysLeft <= 14 ? '🟡' : '🟢';
        
        tasksHTML += `
            <div class="task-item ${isCompleted ? 'completed' : ''}" data-urgency="${daysLeft <= 7 ? 'high' : daysLeft <= 14 ? 'medium' : 'low'}">
                <input type="checkbox" ${isCompleted ? 'checked' : ''} onchange="toggleTask('${subject.id}')">
                <div class="task-info">
                    <h4>${urgencyEmoji} ${subject.name}</h4>
                    <p>⏰ ${timeSlot} | ${subject.hoursPerDay} hours | 📅 Exam: ${formatDate(subject.examDate)} (${daysLeft} days)</p>
                </div>
            </div>
        `;
        
        currentTime = endTime + 0.5; // Add 30-minute break
    });

    dailyTasks.innerHTML = tasksHTML;
}

// Toggle Task
window.toggleTask = function(subjectId) {
    const index = dailyTasksData.indexOf(subjectId);
    if (index > -1) {
        dailyTasksData.splice(index, 1);
    } else {
        dailyTasksData.push(subjectId);
    }
    
    // Save to localStorage
    localStorage.setItem('dailyTasks', JSON.stringify(dailyTasksData));
    generateDailyTasks();
    updateDashboard();
};

// Load Daily Tasks
function loadDailyTasks() {
    const saved = localStorage.getItem('dailyTasks');
    if (saved) {
        dailyTasksData = JSON.parse(saved);
    }
}

// Update Dashboard
function updateDashboard() {
    // Total Subjects
    document.getElementById('totalSubjects').textContent = subjects.length;

    // Study Hours Today
    const totalHours = subjects.reduce((sum, subject) => sum + subject.hoursPerDay, 0);
    document.getElementById('hoursToday').textContent = `${totalHours}h`;

    // Completed Tasks with percentage
    const completionRate = subjects.length > 0 ? Math.round((dailyTasksData.length / subjects.length) * 100) : 0;
    document.getElementById('completedTasks').textContent = `${dailyTasksData.length}/${subjects.length}`;
    
    // Update completion percentage display
    const completedCard = document.querySelector('#completedTasks').closest('.stat-card');
    if (completedCard && !completedCard.querySelector('.completion-bar')) {
        const progressBar = document.createElement('div');
        progressBar.className = 'completion-bar';
        progressBar.innerHTML = `
            <div class="progress-fill" style="width: ${completionRate}%"></div>
        `;
        completedCard.appendChild(progressBar);
    } else if (completedCard) {
        const progressFill = completedCard.querySelector('.progress-fill');
        if (progressFill) {
            progressFill.style.width = `${completionRate}%`;
        }
    }

    // Days Until Next Exam
    if (subjects.length > 0) {
        const sortedByDate = [...subjects].sort((a, b) => new Date(a.examDate) - new Date(b.examDate));
        const nextExam = calculateDaysLeft(sortedByDate[0].examDate);
        const nextExamElement = document.getElementById('daysUntilExam');
        nextExamElement.textContent = nextExam;
        
        // Add urgency styling
        const examCard = nextExamElement.closest('.stat-card');
        if (examCard) {
            examCard.classList.remove('urgent', 'moderate');
            if (nextExam <= 7) {
                examCard.classList.add('urgent');
            } else if (nextExam <= 14) {
                examCard.classList.add('moderate');
            }
        }
    } else {
        document.getElementById('daysUntilExam').textContent = '-';
    }
    
    // Add total study time stat
    updateTotalStudyTime();
}

// Calculate and display total study time
function updateTotalStudyTime() {
    let totalStudyHours = 0;
    
    subjects.forEach(subject => {
        const daysLeft = calculateDaysLeft(subject.examDate);
        totalStudyHours += subject.hoursPerDay * daysLeft;
    });
    
    // You can add this to dashboard if needed
    console.log(`Total study hours planned: ${totalStudyHours}h`);
}