
// ======================================
// JAN SOOCHNA AI - FRONTEND JAVASCRIPT
// ======================================


// 1. GET IMPORTANT HTML ELEMENTS

const complaintForm = document.getElementById("complaintForm");
const confirmation = document.getElementById("confirmation");

const trackForm = document.getElementById("trackForm");
const trackResult = document.getElementById("trackResult");

const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");
const authMessage = document.getElementById("authMessage");


// ======================================
// 2. COMMON API FUNCTION
// ======================================

async function apiRequest(url, options = {}) {

    const response = await fetch(url, {
        credentials: "same-origin",
        ...options,
        headers: {
            ...(options.headers || {})
        }
    });

    let result;

    try {
        result = await response.json();
    } catch {
        throw new Error("Invalid server response");
    }

    if (!response.ok) {
        throw new Error(result.error || "Something went wrong");
    }

    return result;
}


// ======================================
// 3. CREATE ACCOUNT DASHBOARD
// ======================================

const accountPanel = document.createElement("section");

accountPanel.id = "accountPanel";
accountPanel.hidden = true;

accountPanel.innerHTML = `
    <h2>Citizen Dashboard</h2>

    <p id="welcomeMessage"></p>

    <button type="button" id="historyButton">
        View My Complaints
    </button>

    <button type="button" id="logoutButton">
        Logout
    </button>

    <div id="historyResult" aria-live="polite"></div>
`;

const authSection = document.getElementById("authSection");

if (authMessage) {
    authMessage.insertAdjacentElement("afterend", accountPanel);
} else if (authSection) {
    authSection.appendChild(accountPanel);
}


// OFFICER DASHBOARD
const officerPanel = document.createElement("section");
officerPanel.id = "officerPanel";
officerPanel.hidden = true;
officerPanel.innerHTML = `
    <h2>Officer Dashboard</h2>
    <p>Review citizen complaints and update their status.</p>
    <button type="button" id="refreshOfficerComplaints">Refresh Complaints</button>
    <div id="officerComplaintList" aria-live="polite"></div>
`;
accountPanel.insertAdjacentElement("afterend", officerPanel);

const officerList = document.getElementById("officerComplaintList");
const refreshOfficerButton = document.getElementById("refreshOfficerComplaints");

async function loadOfficerComplaints() {
    officerList.textContent = "Loading complaints...";
    try {
        const data = await apiRequest("/api/officer/complaints");
        officerList.replaceChildren();

        if (!data.complaints.length) {
            officerList.textContent = "No complaints have been submitted yet.";
            return;
        }

        data.complaints.forEach(item => {
            const card = document.createElement("article");
            card.className = "officer-complaint-card";

            const heading = document.createElement("h3");
            heading.textContent = item.id + " — " + item.category;

            const details = document.createElement("p");
            details.textContent =
                "Location: " + item.location +
                "\\nCitizen: " + (item.username || "Account unavailable") +
                "\\nDescription: " + item.description +
                "\\nSubmitted: " + item.created_at +
                "\\nCurrent status: " + item.status;

            const select = document.createElement("select");
            select.setAttribute("aria-label", "New status for " + item.id);

            ["Pending", "In Progress", "Resolved", "Rejected"].forEach(status => {
                const option = document.createElement("option");
                option.value = status;
                option.textContent = status;
                option.selected = status === item.status;
                select.appendChild(option);
            });

            const update = document.createElement("button");
            update.type = "button";
            update.textContent = "Update Status";
            update.addEventListener("click", async () => {
                update.disabled = true;
                try {
                    await apiRequest(
                        "/api/officer/complaints/" + encodeURIComponent(item.id) + "/status",
                        {
                            method: "PATCH",
                            headers: {"Content-Type": "application/json"},
                            body: JSON.stringify({status: select.value})
                        }
                    );
                    details.textContent =
                        "Location: " + item.location +
                        "\\nCitizen: " + (item.username || "Account unavailable") +
                        "\\nDescription: " + item.description +
                        "\\nSubmitted: " + item.created_at +
                        "\\nCurrent status: " + select.value;
                    update.textContent = "Updated";
                    await loadOfficerComplaints();
                } catch (error) {
                    alert(error.message);
                } finally {
                    update.disabled = false;
                }
            });

            card.append(heading, details, select, update);
            officerList.appendChild(card);
        });
    } catch (error) {
        officerList.textContent = error.message;
    }
}

refreshOfficerButton.addEventListener("click", loadOfficerComplaints);

const welcomeMessage = document.getElementById("welcomeMessage");
const historyButton = document.getElementById("historyButton");
const logoutButton = document.getElementById("logoutButton");
const historyResult = document.getElementById("historyResult");


// ======================================
// 4. LOGIN SESSION CHECK
// ======================================

async function checkSession() {

    try {

        const result = await apiRequest("/api/me");

        if (result.logged_in) {
            showAccount(result.username, result.role);
        } else {
            hideAccount();
        }

    } catch (error) {

        hideAccount();

        console.error("Session check failed:", error.message);
    }
}


// ======================================
// 5. SHOW CITIZEN ACCOUNT
// ======================================

function showAccount(username, role = "citizen") {

    accountPanel.hidden = false;
    officerPanel.hidden = role !== "officer";

    welcomeMessage.textContent =
        "Welcome, " + username + "! You are logged in as " + role + ".";

    if (role === "officer") {
        loadOfficerComplaints();
    }

    if (authMessage) {
        authMessage.textContent = "Login successful!";
    }
}


// ======================================
// 6. HIDE CITIZEN ACCOUNT
// ======================================

function hideAccount() {

    accountPanel.hidden = true;
    officerPanel.hidden = true;

    if (historyResult) {
        historyResult.textContent = "";
    }
}


// ======================================
// 7. CITIZEN REGISTRATION
// ======================================

if (registerForm) {

    registerForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const username = document.getElementById(
            "registerUsername"
        ).value.trim();

        const password = document.getElementById(
            "registerPassword"
        ).value;

        authMessage.textContent = "Creating your account...";

        try {

            const result = await apiRequest("/api/register", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    username: username,
                    password: password
                })

            });

            authMessage.textContent =
                result.message + " You can now login.";

            registerForm.reset();

        } catch (error) {

            authMessage.textContent = error.message;
        }

    });

}


// ======================================
// 8. USER LOGIN
// ======================================

if (loginForm) {

    loginForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const username = document.getElementById(
            "loginUsername"
        ).value.trim();

        const password = document.getElementById(
            "loginPassword"
        ).value;

        authMessage.textContent = "Logging in...";

        try {

            const result = await apiRequest("/api/login", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    username: username,
                    password: password
                })

            });

            loginForm.reset();

            showAccount(result.username, result.role);

        } catch (error) {

            authMessage.textContent = error.message;
        }

    });

}


// ======================================
// 9. SUBMIT COMPLAINT
// ======================================

if (complaintForm) {

    complaintForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const complaint = {

            category: document.getElementById("category").value,

            location: document.getElementById("location").value.trim(),

            description: document.getElementById("description").value.trim()

        };

        confirmation.textContent = "Submitting complaint...";

        try {

            const result = await apiRequest("/api/complaints", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(complaint)

            });

            confirmation.textContent =
                "Complaint saved successfully! Your Complaint ID is: " +
                result.complaintID;

            complaintForm.reset();

        } catch (error) {

            confirmation.textContent = error.message;
        }

    });

}


// ======================================
// 10. TRACK COMPLAINT
// ======================================

if (trackForm) {

    trackForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const enteredID = document.getElementById(
            "trackID"
        ).value.trim();

        trackResult.textContent = "Searching for complaint...";

        try {

            const result = await apiRequest(
                "/api/complaints/" + encodeURIComponent(enteredID)
            );

            trackResult.textContent =
                "Complaint Found!\n" +
                "Complaint ID: " + result.id + "\n" +
                "Category: " + result.category + "\n" +
                "Location: " + result.location + "\n" +
                "Status: " + result.status + "\n" +
                "Date: " + result.created_at;

        } catch (error) {

            trackResult.textContent = error.message;
        }

    });

}


// ======================================
// 11. VIEW MY COMPLAINTS
// ======================================

if (historyButton) {

    historyButton.addEventListener("click", async function() {

        historyResult.textContent = "Loading your complaints...";

        try {

            const result = await apiRequest("/api/my-complaints");

            historyResult.textContent = "";

            if (result.complaints.length === 0) {

                historyResult.textContent =
                    "You have not submitted any complaints yet.";

                return;
            }

            result.complaints.forEach(function(complaint) {

                const complaintCard = document.createElement("div");

                complaintCard.style.padding = "12px";
                complaintCard.style.margin = "12px 0";
                complaintCard.style.border = "1px solid #ccc";
                complaintCard.style.borderRadius = "6px";

                const details = document.createElement("p");

                details.textContent =
                    "Complaint ID: " + complaint.id +
                    "\nCategory: " + complaint.category +
                    "\nLocation: " + complaint.location +
                    "\nStatus: " + complaint.status +
                    "\nDate: " + complaint.created_at;

                details.style.whiteSpace = "pre-line";

                complaintCard.appendChild(details);

                const timelineButton = document.createElement("button");
                timelineButton.type = "button";
                timelineButton.textContent = "View Status Timeline";
                const timeline = document.createElement("div");
                timeline.className = "complaint-timeline";
                timeline.hidden = true;
                timeline.setAttribute("aria-live", "polite");

                timelineButton.addEventListener("click", async () => {
                    timeline.hidden = false;
                    timeline.textContent = "Loading status history...";
                    try {
                        const data = await apiRequest(
                            "/api/complaints/" + encodeURIComponent(complaint.id) + "/history"
                        );
                        timeline.replaceChildren();
                        if (!data.history.length) {
                            timeline.textContent = "No status history available.";
                        }
                        data.history.forEach(entry => {
                            const line = document.createElement("p");
                            line.textContent = entry.status + " — " + entry.changed_at +
                                (entry.changed_by ? " — Updated by " + entry.changed_by : " — Initial status");
                            timeline.appendChild(line);
                        });
                    } catch (error) {
                        timeline.textContent = error.message;
                    }
                });

                complaintCard.append(timelineButton, timeline);
                historyResult.appendChild(complaintCard);

            });

        } catch (error) {

            historyResult.textContent = error.message;
        }

    });

}


// ======================================
// 12. LOGOUT
// ======================================

if (logoutButton) {

    logoutButton.addEventListener("click", async function() {

        try {

            const result = await apiRequest("/api/logout", {
                method: "POST"
            });

            hideAccount();

            if (authMessage) {
                authMessage.textContent = result.message;
            }

        } catch (error) {

            if (authMessage) {
                authMessage.textContent = error.message;
            }
        }

    });

}


// ======================================
// 13. HOMEPAGE NAVIGATION BUTTONS
// ======================================

const homeButtons = document.querySelectorAll("main > button");

if (homeButtons.length >= 2) {

    homeButtons[0].addEventListener("click", function() {

        document.getElementById("complaintForm").scrollIntoView({
            behavior: "smooth"
        });

    });

    homeButtons[1].addEventListener("click", function() {

        document.getElementById("trackForm").scrollIntoView({
            behavior: "smooth"
        });

    });

}


// ======================================
// 14. CHECK LOGIN WHEN PAGE LOADS
// ======================================

checkSession();

/* =========================================
   JAN SOOCHNA AI - 5 LANGUAGE SUPPORT
   ========================================= */

const janLanguageSelect = document.getElementById("languageSelect");

const janTranslations = {

    en: {
        subtitle: "Citizen Grievance Portal",
        nav: ["Home", "Complaints", "Track Request", "My Account"],
        heroTag: "DIGITAL INDIA • CITIZEN SERVICES",
        heroFirst: "Your Voice Matters.",
        heroSecond: "Your Problems Deserve Solutions.",
        heroDesc: "A simple and accessible platform to register public complaints and track their progress. Your voice matters, and we are here to listen.",
        heroNote: "Simple Services • Transparent Process • For Citizens",
        heroButtons: ["Register a Complaint →", "Track Your Complaint →"],
        sections: [
            ["OUR SERVICES", "How Can We Help You?", "Access essential citizen services in one place."],
            ["CITIZEN SUPPORT", "Raise and Track Your Concerns", ""],
            ["YOUR PERSONAL SPACE", "Citizen Account", "Register or log in to manage your complaints."]
        ],
        cards: [
            ["Register Complaint", "Submit your complaint about public services through a simple online form.", "Submit now →"],
            ["Track Complaint", "Check the current status of your previously submitted complaint.", "Track now →"],
            ["Citizen Account", "Create an account, log in and view your registered complaints.", "Access account →"]
        ],
        panels: [
            ["Submit Your Complaint", "Tell us about the issue you are facing."],
            ["Track Your Complaint", "Check your complaint progress."]
        ],
        labels: [
            "Complaint Category", "Location", "Describe Your Complaint",
            "Complaint ID", "Username", "Password", "Username", "Password"
        ],
        placeholders: [
            "Select Category", "Enter your village or district",
            "Explain your problem here...", "Example: JSA-1234567890",
            "Choose a username", "Create a password",
            "Enter your username", "Enter your password"
        ],
        categories: ["Select Category", "Water Supply", "Electricity", "Roads", "Healthcare", "Other"],
        formButtons: ["Submit Complaint →", "Find My Complaint →", "Create Account", "Login to Account"],
        authTitles: ["Create Your Account", "Welcome Back"],
        authDescriptions: ["New citizen? Register here.", "Already registered? Log in."],
        footer: "Har awaaz suni jaaye, har shikayat samjhi jaaye.",
        dashboard: "Citizen Dashboard",
        history: "View My Complaints",
        logout: "Logout",
        welcome: "Welcome, {name}! You are logged in."
    },

    hi: {
        subtitle: "नागरिक शिकायत पोर्टल",
        nav: ["होम", "शिकायतें", "शिकायत ट्रैक करें", "मेरा खाता"],
        heroTag: "डिजिटल इंडिया • नागरिक सेवाएँ",
        heroFirst: "आपकी आवाज़ महत्वपूर्ण है।",
        heroSecond: "आपकी समस्याओं का समाधान जरूरी है।",
        heroDesc: "सार्वजनिक सेवाओं से जुड़ी शिकायतें दर्ज करें और उनकी स्थिति जानें। हम आपकी बात सुनने के लिए यहाँ हैं।",
        heroNote: "सरल सेवा • पारदर्शी प्रक्रिया • नागरिकों के लिए",
        heroButtons: ["शिकायत दर्ज करें →", "शिकायत की स्थिति देखें →"],
        sections: [
            ["हमारी सेवाएँ", "हम आपकी कैसे मदद कर सकते हैं?", "सभी जरूरी नागरिक सेवाएँ एक ही जगह।"],
            ["नागरिक सहायता", "अपनी समस्या दर्ज करें और स्थिति देखें", ""],
            ["आपका व्यक्तिगत क्षेत्र", "नागरिक खाता", "अपनी शिकायतें देखने के लिए रजिस्टर करें या लॉगिन करें।"]
        ],
        cards: [
            ["शिकायत दर्ज करें", "सरल ऑनलाइन फॉर्म से अपनी सार्वजनिक सेवा संबंधी शिकायत दर्ज करें।", "अभी दर्ज करें →"],
            ["शिकायत ट्रैक करें", "अपनी दर्ज की गई शिकायत की वर्तमान स्थिति जानें।", "अभी देखें →"],
            ["नागरिक खाता", "अपना खाता बनाएँ और अपनी शिकायतें देखें।", "खाता खोलें →"]
        ],
        panels: [
            ["अपनी शिकायत दर्ज करें", "हमें अपनी समस्या के बारे में बताएँ।"],
            ["शिकायत की स्थिति देखें", "अपनी शिकायत की प्रगति जानें।"]
        ],
        labels: ["शिकायत की श्रेणी", "स्थान", "अपनी शिकायत बताएँ", "शिकायत आईडी", "यूज़रनेम", "पासवर्ड", "यूज़रनेम", "पासवर्ड"],
        placeholders: [
            "श्रेणी चुनें", "गाँव या जिले का नाम लिखें",
            "अपनी समस्या यहाँ लिखें...", "उदाहरण: JSA-1234567890",
            "यूज़रनेम चुनें", "पासवर्ड बनाएँ",
            "अपना यूज़रनेम लिखें", "अपना पासवर्ड लिखें"
        ],
        categories: ["श्रेणी चुनें", "पानी की आपूर्ति", "बिजली", "सड़कें", "स्वास्थ्य सेवाएँ", "अन्य"],
        formButtons: ["शिकायत दर्ज करें →", "शिकायत खोजें →", "खाता बनाएँ", "लॉगिन करें"],
        authTitles: ["अपना खाता बनाएँ", "वापस आपका स्वागत है"],
        authDescriptions: ["नए नागरिक हैं? यहाँ रजिस्टर करें।", "पहले से खाता है? लॉगिन करें।"],
        footer: "हर आवाज़ सुनी जाए, हर शिकायत समझी जाए।",
        dashboard: "नागरिक डैशबोर्ड",
        history: "मेरी शिकायतें देखें",
        logout: "लॉगआउट",
        welcome: "स्वागत है, {name}! आप लॉगिन हैं।"
    },

    bundeli: {
        subtitle: "नागरिकन की शिकायत सेवा",
        nav: ["घर", "शिकायत", "शिकायत देखो", "अपन खाता"],
        heroTag: "डिजिटल सेवा • नागरिकन के लाने",
        heroFirst: "तुम्हारी बात जरूरी है।",
        heroSecond: "तुम्हारी समस्या को हल मिलना चाहिए।",
        heroDesc: "सरकारी सेवा में जो परेशानी आवै, उसकी शिकायत दर्ज करवाव और उसकी स्थिति देखत रहो। हम तुम्हारी बात सुनैं।",
        heroNote: "सरल सेवा • साफ प्रक्रिया • सब नागरिकन के लाने",
        heroButtons: ["शिकायत दर्ज करवाव →", "शिकायत देखव →"],
        sections: [
            ["हमारी सेवाएँ", "हम तुम्हारी का मदद कर सकत हैं?", "जरूरी नागरिक सेवाएँ एके जगह।"],
            ["नागरिक सहायता", "अपनी बात बताव और शिकायत देखव", ""],
            ["तुम्हारो खाता", "नागरिक खाता", "अपनी शिकायतें देखन के लाने खाता बनाव या लॉगिन करव।"]
        ],
        cards: [
            ["शिकायत लिखवाव", "ऑनलाइन फॉर्म में अपनी समस्या की शिकायत दर्ज करवाव।", "अबै लिखवाव →"],
            ["शिकायत देखव", "अपनी पुरानी शिकायत की हालत देखव।", "अबै देखव →"],
            ["नागरिक खाता", "अपन खाता बनाव और शिकायतें देखव।", "खाता खोलव →"]
        ],
        panels: [
            ["अपनी शिकायत लिखवाव", "अपनी परेशानी हमैं बताव।"],
            ["शिकायत की हालत देखव", "अपनी शिकायत की जानकारी देखव।"]
        ],
        labels: ["शिकायत की किस्म", "जगह", "अपनी शिकायत बताव", "शिकायत आईडी", "यूजरनेम", "पासवर्ड", "यूजरनेम", "पासवर्ड"],
        placeholders: [
            "श्रेणी चुनव", "अपनो गाँव या जिला लिखव",
            "अपनी परेशानी यहाँ लिखव...", "उदाहरण: JSA-1234567890",
            "यूजरनेम चुनव", "पासवर्ड बनाव",
            "अपनो यूजरनेम लिखव", "अपनो पासवर्ड लिखव"
        ],
        categories: ["श्रेणी चुनव", "पानी", "बिजली", "सड़क", "स्वास्थ्य सेवा", "दूसरी"],
        formButtons: ["शिकायत दर्ज करवाव →", "शिकायत खोजव →", "खाता बनाव", "लॉगिन करव"],
        authTitles: ["अपनो खाता बनाव", "फिर से स्वागत है"],
        authDescriptions: ["नए हो? यहाँ रजिस्टर करव।", "पहले से खाता है? लॉगिन करव।"],
        footer: "हर बात सुनी जाए, हर शिकायत समझी जाए।",
        dashboard: "नागरिक डैशबोर्ड",
        history: "मेरी शिकायतें देखव",
        logout: "लॉगआउट",
        welcome: "स्वागत है, {name}! तुम लॉगिन हो।"
    },

    malvi: {
        subtitle: "नागरिक शिकायत पोर्टल",
        nav: ["घर", "शिकायतां", "शिकायत देखो", "म्हारो खातो"],
        heroTag: "डिजिटल सेवा • नागरिकन खातर",
        heroFirst: "थारी बात जरूरी है।",
        heroSecond: "थारी परेशानी रो हल मिलणो चाहिए।",
        heroDesc: "सरकारी सेवा में आवती परेशानी री शिकायत दर्ज करो अने ई री स्थिति जाणो। अमे थारी बात सुणवां।",
        heroNote: "सरल सेवा • साफ प्रक्रिया • सब खातर",
        heroButtons: ["शिकायत दर्ज करो →", "शिकायत देखो →"],
        sections: [
            ["अमरी सेवाएं", "अमे थारी के मदद करी सकां?", "जरूरी नागरिक सेवाएं एके जगा।"],
            ["नागरिक मदद", "अपरी बात बताओ अने शिकायत देखो", ""],
            ["थारो निजी खातो", "नागरिक खातो", "अपरी शिकायत देखण खातर खातो बनाओ या लॉगिन करो।"]
        ],
        cards: [
            ["शिकायत दर्ज करो", "सरल फॉर्म में सार्वजनिक सेवा री परेशानी लिखो।", "अभी दर्ज करो →"],
            ["शिकायत देखो", "अपरी शिकायत री चालू स्थिति जाणो।", "अभी देखो →"],
            ["नागरिक खातो", "अपरो खातो बनाओ अने शिकायतां देखो।", "खातो खोलो →"]
        ],
        panels: [
            ["अपरी शिकायत दर्ज करो", "थारी परेशानी अमने बताओ।"],
            ["शिकायत री स्थिति देखो", "अपरी शिकायत री प्रगति जाणो।"]
        ],
        labels: ["शिकायत री श्रेणी", "जग्या", "अपरी शिकायत बताओ", "शिकायत आईडी", "यूजरनेम", "पासवर्ड", "यूजरनेम", "पासवर्ड"],
        placeholders: [
            "श्रेणी चुनो", "गाम या जिला रो नाम लिखो",
            "अपरी परेशानी इठे लिखो...", "उदाहरण: JSA-1234567890",
            "यूजरनेम चुनो", "पासवर्ड बनाओ",
            "अपरो यूजरनेम लिखो", "अपरो पासवर्ड लिखो"
        ],
        categories: ["श्रेणी चुनो", "पाणी री सप्लाई", "बिजली", "सड़कां", "स्वास्थ्य सेवा", "बीजी"],
        formButtons: ["शिकायत दर्ज करो →", "शिकायत खोजो →", "खातो बनाओ", "लॉगिन करो"],
        authTitles: ["अपरो खातो बनाओ", "फेर सूं स्वागत है"],
        authDescriptions: ["नवा हो? इठे रजिस्टर करो।", "पेलां सूं खातो है? लॉगिन करो।"],
        footer: "हर आवाज सुणी जाए, हर शिकायत समझी जाए।",
        dashboard: "नागरिक डैशबोर्ड",
        history: "म्हारी शिकायतां देखो",
        logout: "लॉगआउट",
        welcome: "स्वागत है, {name}! थूं लॉगिन हो।"
    },

    nimadi: {
        subtitle: "नागरिक शिकायत पोर्टल",
        nav: ["घर", "शिकायत", "शिकायत देखो", "म्हारो खातो"],
        heroTag: "डिजिटल सेवा • नागरिकन खातर",
        heroFirst: "थारी बात जरूरी है।",
        heroSecond: "थारी समस्या को हल मिलणो चाहिए।",
        heroDesc: "सरकारी सेवा में आवती दिक्कत री शिकायत दर्ज करो अने ई री जानकारी देखो। अमे थारी बात सुणां।",
        heroNote: "सरल सेवा • साफ तरीका • सब नागरिकन खातर",
        heroButtons: ["शिकायत दर्ज करो →", "शिकायत देखो →"],
        sections: [
            ["अमरी सेवाएं", "अमे थारी कशी मदद कर सकां?", "जरूरी नागरिक सेवाएं एके जगह।"],
            ["नागरिक मदद", "अपरी समस्या बताओ अने शिकायत देखो", ""],
            ["थारो खातो", "नागरिक खातो", "अपरी शिकायत देखण खातर खातो बनाओ या लॉगिन करो।"]
        ],
        cards: [
            ["शिकायत दर्ज करो", "ऑनलाइन फॉर्म में थारी समस्या लिखो।", "अभी दर्ज करो →"],
            ["शिकायत देखो", "अपरी शिकायत री स्थिति जाणो।", "अभी देखो →"],
            ["नागरिक खातो", "अपरो खातो बनाओ अने शिकायतां देखो।", "खातो खोलो →"]
        ],
        panels: [
            ["अपरी शिकायत दर्ज करो", "थारी समस्या अमने बताओ।"],
            ["शिकायत री स्थिति देखो", "अपरी शिकायत री जानकारी जाणो।"]
        ],
        labels: ["शिकायत री किसम", "जगह", "अपरी शिकायत बताओ", "शिकायत आईडी", "यूजरनेम", "पासवर्ड", "यूजरनेम", "पासवर्ड"],
        placeholders: [
            "किसम चुनो", "गाम या जिला रो नाम लिखो",
            "अपरी समस्या इठे लिखो...", "उदाहरण: JSA-1234567890",
            "यूजरनेम चुनो", "पासवर्ड बनाओ",
            "अपरो यूजरनेम लिखो", "अपरो पासवर्ड लिखो"
        ],
        categories: ["किसम चुनो", "पाणी री सप्लाई", "बिजली", "सड़क", "स्वास्थ्य सेवा", "बीजी"],
        formButtons: ["शिकायत दर्ज करो →", "शिकायत खोजो →", "खातो बनाओ", "लॉगिन करो"],
        authTitles: ["अपरो खातो बनाओ", "फेर सूं स्वागत है"],
        authDescriptions: ["नवा हो? इठे रजिस्टर करो।", "पेलां सूं खातो है? लॉगिन करो।"],
        footer: "हर आवाज सुणी जाए, हर शिकायत समझी जाए।",
        dashboard: "नागरिक डैशबोर्ड",
        history: "म्हारी शिकायतां देखो",
        logout: "लॉगआउट",
        welcome: "स्वागत है, {name}! थूं लॉगिन हो।"
    }
};


// Current language
let janCurrentLanguage = "en";


// Apply selected language
function applyJanLanguage(language) {

    const t = janTranslations[language] || janTranslations.en;

    janCurrentLanguage = language;

    // Header
    document.querySelector(".brand-text small").textContent = t.subtitle;

    document.querySelectorAll(".navigation a").forEach((element, index) => {
        element.textContent = t.nav[index];
    });

    // Hero
    document.querySelector(".hero-content .eyebrow").textContent = t.heroTag;

    document.querySelector(".hero-content h2").innerHTML =
        t.heroFirst + "<span>" + t.heroSecond + "</span>";

    document.querySelector(".hero-content > p").textContent = t.heroDesc;
    document.querySelector(".hero-note").textContent = t.heroNote;

    document.querySelectorAll(".hero-button").forEach((element, index) => {
        element.textContent = t.heroButtons[index];
    });

    // Section headings
    document.querySelectorAll("main .section-heading").forEach((section, index) => {

        if (!t.sections[index]) return;

        const content = t.sections[index];

        section.querySelector(".eyebrow").textContent = content[0];
        section.querySelector("h2").textContent = content[1];

        const paragraph = section.querySelector("p");

        if (paragraph) {
            paragraph.textContent = content[2];
        }
    });

    // Service cards
    document.querySelectorAll(".service-card").forEach((card, index) => {

        const content = t.cards[index];

        if (!content) return;

        card.querySelector("h3").textContent = content[0];
        card.querySelector("p").textContent = content[1];
        card.querySelector("a").textContent = content[2];
    });

    // Form panel headings
    document.querySelectorAll(".panel-heading").forEach((panel, index) => {

        const content = t.panels[index];

        if (!content) return;

        panel.querySelector("h2").textContent = content[0];
        panel.querySelector("p").textContent = content[1];
    });

    // Form labels
    document.querySelectorAll("main label:not(.language-label)").forEach((label, index) => {

        if (t.labels[index]) {
            label.textContent = t.labels[index];
        }
    });

    // Input placeholders
    const placeholderIDs = [
        "category",
        "location",
        "description",
        "trackID",
        "registerUsername",
        "registerPassword",
        "loginUsername",
        "loginPassword"
    ];

    placeholderIDs.forEach((id, index) => {

        const element = document.getElementById(id);

        if (element && element.tagName === "SELECT") {
            const firstOption = element.options[0];
            firstOption.textContent = t.placeholders[index];

        } else if (element) {
            element.placeholder = t.placeholders[index];
        }
    });

    // Complaint categories
    const categorySelect = document.getElementById("category");

    if (categorySelect) {
        t.categories.forEach((category, index) => {

            if (categorySelect.options[index]) {
                categorySelect.options[index].textContent = category;
            }

        });
    }

    // Submit buttons
    document.querySelectorAll(".form-button").forEach((button, index) => {

        if (t.formButtons[index]) {
            button.textContent = t.formButtons[index];
        }
    });

    // Registration and login cards
    document.querySelectorAll(".auth-card").forEach((card, index) => {

        card.querySelector("h3").textContent = t.authTitles[index];
        card.querySelector("p").textContent = t.authDescriptions[index];
    });

    // Footer
    document.querySelector(".site-footer p").textContent = t.footer;

    // Citizen dashboard
    const dashboard = document.getElementById("accountPanel");

    if (dashboard) {

        dashboard.querySelector("h2").textContent = t.dashboard;

        document.getElementById("historyButton").textContent = t.history;
        document.getElementById("logoutButton").textContent = t.logout;

        const welcome = document.getElementById("welcomeMessage");

        if (welcome && janLoggedInUsername) {
            welcome.textContent = t.welcome.replace(
                "{name}",
                janLoggedInUsername
            );
        }
    }
}


// Keep username available for translated dashboard
let janLoggedInUsername = "";


// Update dashboard text after successful login
const originalShowAccount = showAccount;

showAccount = function(username) {

    janLoggedInUsername = username;

    originalShowAccount(username);

    applyJanLanguage(janCurrentLanguage);
};


// Language selector event
if (janLanguageSelect) {

    janLanguageSelect.addEventListener("change", function() {

        applyJanLanguage(this.value);

    });

}


// Initial language
applyJanLanguage("en");


/* =========================================
   JAN SOOCHNA AI - VOICE COMPLAINT
   ========================================= */

const complaintDescription =
    document.getElementById("description");

const voiceLanguageSelect =
    document.getElementById("languageSelect");

const voiceLocales = {
    en: "en-IN",
    hi: "hi-IN",
    bundeli: "hi-IN",
    malvi: "hi-IN",
    nimadi: "hi-IN"
};

const voiceMessages = {
    en: {
        start: "🎙 Start Voice Input",
        stop: "⏹ Stop Recording",
        listening: "Listening... Please speak.",
        ready: "Voice input stopped.",
        unsupported: "Voice input is not supported in this browser.",
        permission: "Microphone permission denied. Please allow microphone access.",
        network: "Network error. Please check your internet connection.",
        noSpeech: "No speech detected. Please try again.",
        error: "Voice input could not be started."
    },
    hi: {
        start: "🎙 बोलकर लिखें",
        stop: "⏹ रिकॉर्डिंग रोकें",
        listening: "सुन रहे हैं... कृपया बोलें।",
        ready: "वॉइस इनपुट बंद हो गया।",
        unsupported: "इस ब्राउज़र में वॉइस सुविधा उपलब्ध नहीं है।",
        permission: "माइक्रोफ़ोन की अनुमति नहीं मिली।",
        network: "नेटवर्क की समस्या है। इंटरनेट जाँचें।",
        noSpeech: "आवाज़ सुनाई नहीं दी। दोबारा कोशिश करें।",
        error: "वॉइस सुविधा शुरू नहीं हो सकी।"
    },
    bundeli: {
        start: "🎙 बोल के लिखवाव",
        stop: "⏹ रिकॉर्डिंग बंद करव",
        listening: "सुन रए हैं... बोलव।",
        ready: "आवाज लिखना बंद हो गओ।",
        unsupported: "ई ब्राउजर में आवाज वाली सुविधा नईं है।",
        permission: "माइक्रोफोन की अनुमति नईं मिली।",
        network: "नेटवर्क में दिक्कत है।",
        noSpeech: "कोई आवाज नईं मिली। फेर कोशिश करव।",
        error: "आवाज वाली सुविधा शुरू नईं हुई।"
    },
    malvi: {
        start: "🎙 बोल के लिखो",
        stop: "⏹ रिकॉर्डिंग बंद करो",
        listening: "सुण रया है... बोलो।",
        ready: "आवाज लिखण बंद हुई।",
        unsupported: "इ ब्राउजर में आवाज री सुविधा कोनी।",
        permission: "माइक्रोफोन री अनुमति नी मिली।",
        network: "नेटवर्क में दिक्कत है।",
        noSpeech: "आवाज नी सुणाई दी। फेर कोशिश करो।",
        error: "आवाज री सुविधा शुरू नी हुई।"
    },
    nimadi: {
        start: "🎙 बोल के लिखो",
        stop: "⏹ रिकॉर्डिंग बंद करो",
        listening: "सुण रया हैं... बोलो।",
        ready: "आवाज लिखण बंद हुई।",
        unsupported: "इ ब्राउजर में आवाज री सुविधा कोनी।",
        permission: "माइक्रोफोन री अनुमति नी मिली।",
        network: "नेटवर्क में दिक्कत है।",
        noSpeech: "आवाज नी मिली। फेर कोशिश करो।",
        error: "आवाज री सुविधा शुरू नी हुई।"
    }
};


// Create microphone button dynamically

const voiceButton = document.createElement("button");

voiceButton.type = "button";
voiceButton.id = "voiceButton";
voiceButton.className = "voice-button";


const voiceStatus = document.createElement("p");

voiceStatus.id = "voiceStatus";
voiceStatus.setAttribute("aria-live", "polite");


if (complaintDescription) {

    complaintDescription.insertAdjacentElement(
        "afterend",
        voiceButton
    );

    voiceButton.insertAdjacentElement(
        "afterend",
        voiceStatus
    );

}


// Browser speech recognition support

const SpeechRecognitionAPI =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;


let recognition = null;
let isRecording = false;


// Current voice language messages

function getVoiceMessages() {

    const language = janCurrentLanguage || "en";

    return voiceMessages[language] || voiceMessages.en;

}


// Update voice button language

function updateVoiceButtonText() {

    const messages = getVoiceMessages();

    if (!isRecording) {
        voiceButton.textContent = messages.start;
    } else {
        voiceButton.textContent = messages.stop;
    }

}


// Voice recording

function startVoiceInput() {

    const messages = getVoiceMessages();

    if (!SpeechRecognitionAPI) {

        voiceStatus.textContent = messages.unsupported;

        return;
    }

    if (isRecording && recognition) {

        recognition.stop();

        return;
    }

    recognition = new SpeechRecognitionAPI();

    recognition.lang =
        voiceLocales[janCurrentLanguage] || "hi-IN";

    recognition.continuous = false;

    recognition.interimResults = true;

    recognition.maxAlternatives = 1;


    recognition.onstart = function() {

        isRecording = true;

        updateVoiceButtonText();

        voiceStatus.textContent =
            getVoiceMessages().listening;

    };


    recognition.onresult = function(event) {

        let finalTranscript = "";

        for (
            let i = event.resultIndex;
            i < event.results.length;
            i++
        ) {

            if (event.results[i].isFinal) {

                finalTranscript +=
                    event.results[i][0].transcript;

            }

        }

        if (finalTranscript.trim()) {

            const existingText =
                complaintDescription.value.trim();

            complaintDescription.value =
                existingText
                    ? existingText + " " + finalTranscript.trim()
                    : finalTranscript.trim();

            complaintDescription.dispatchEvent(
                new Event("input", { bubbles: true })
            );

        }

    };


    recognition.onerror = function(event) {

        const currentMessages = getVoiceMessages();

        const errorMessages = {
            "not-allowed": currentMessages.permission,
            "service-not-allowed": currentMessages.permission,
            "network": currentMessages.network,
            "no-speech": currentMessages.noSpeech
        };

        voiceStatus.textContent =
            errorMessages[event.error] ||
            currentMessages.error;

    };


    recognition.onend = function() {

        isRecording = false;

        updateVoiceButtonText();

        if (voiceStatus.textContent === messages.listening) {

            voiceStatus.textContent =
                getVoiceMessages().ready;

        }

    };


    try {

        recognition.start();

    } catch (error) {

        isRecording = false;

        updateVoiceButtonText();

        voiceStatus.textContent =
            getVoiceMessages().error;

    }

}


// Microphone button click

voiceButton.addEventListener(
    "click",
    startVoiceInput
);


// Change voice labels when website language changes

if (voiceLanguageSelect) {

    voiceLanguageSelect.addEventListener(
        "change",
        updateVoiceButtonText
    );

}


// Initial setup

if (!SpeechRecognitionAPI) {

    voiceButton.disabled = true;

    voiceStatus.textContent =
        getVoiceMessages().unsupported;

}

updateVoiceButtonText();

/* =========================================
   JAN SOOCHNA AI - AI ANALYSIS INTERFACE
   ========================================= */

const aiDescription = document.getElementById("description");
const aiCategory = document.getElementById("category");

const aiPanel = document.createElement("div");
aiPanel.id = "aiPanel";

aiPanel.innerHTML = `
    <label class="ai-consent">
        <input type="checkbox" id="aiConsent">
        I agree to send my complaint description to an
        external AI service for analysis. I will avoid
        entering personal or sensitive information.
    </label>

    <button type="button" id="aiAnalyzeButton">
        ✨ Analyze Complaint with AI
    </button>

    <div id="aiResult" aria-live="polite"></div>
`;

if (voiceStatus) {
    voiceStatus.insertAdjacentElement("afterend", aiPanel);
} else if (aiDescription) {
    aiDescription.insertAdjacentElement("afterend", aiPanel);
}

const aiConsent = document.getElementById("aiConsent");
const aiAnalyzeButton = document.getElementById("aiAnalyzeButton");
const aiResult = document.getElementById("aiResult");


if (aiAnalyzeButton) {

    aiAnalyzeButton.addEventListener("click", async function() {

        if (!aiConsent.checked) {
            aiResult.textContent =
                "Please provide consent before using AI analysis.";
            return;
        }

        if (!aiDescription.value.trim()) {
            aiResult.textContent =
                "Please enter your complaint first.";
            return;
        }

        aiAnalyzeButton.disabled = true;
        aiResult.textContent = "AI is analyzing your complaint...";

        try {

            const result = await apiRequest("/api/ai/analyze", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    category: aiCategory.value,
                    description: aiDescription.value.trim(),
                    consent: true
                })

            });

            aiResult.replaceChildren();

            const heading = document.createElement("h3");
            heading.textContent = "AI Analysis Result";

            const categoryText = document.createElement("p");
            categoryText.textContent =
                "Suggested Category: " + result.category;

            const summaryText = document.createElement("p");
            summaryText.textContent =
                "Complaint Summary: " + result.summary;

            const applyButton = document.createElement("button");
            applyButton.type = "button";
            applyButton.textContent = "Use Suggested Category";

            applyButton.addEventListener("click", function() {

                aiCategory.value = result.category;

                aiResult.dataset.applied = "true";
                applyButton.textContent = "Category Applied";

                aiCategory.dispatchEvent(
                    new Event("change", { bubbles: true })
                );
            });

            aiResult.append(
                heading,
                categoryText,
                summaryText,
                applyButton
            );

        } catch (error) {

            aiResult.textContent = error.message;

        } finally {

            aiAnalyzeButton.disabled = false;

        }

    });

}
