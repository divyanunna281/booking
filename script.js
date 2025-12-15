const form = document.getElementById("booking-form");
const nameInput = document.getElementById("name");
const villageInput = document.getElementById("village");
const emailInput = document.getElementById("email");
const phoneInput = document.getElementById("phone");
const doctorInput = document.getElementById("doctor");
const dateInput = document.getElementById("date");
const timeInput = document.getElementById("time");
const list = document.getElementById("appointment-list");
const todayStr = new Date().toISOString().split("T")[0];
dateInput.min = todayStr;
const ALL_SLOTS = [];
function filterPastTimesForToday(options) {
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    return options.filter(timeStr => {
        const [h, m] = timeStr.split(":").map(Number);
        const mins = h * 60 + m;
        return mins > currentMinutes;   // only future slots
    });
}
function addSlots(startH, startM, endH, endM) {
  let mins = startH * 60 + startM;
  const end = endH * 60 + endM;

  while (mins <= end) {
    const h = String(Math.floor(mins / 60)).padStart(2, "0");
    const m = String(mins % 60).padStart(2, "0");
    ALL_SLOTS.push(`${h}:${m}`);
    mins += 10;
  }
}
function to12Hour(t) {
    const [hStr, m] = t.split(":");
    let h = Number(hStr);
    const period = h < 12 ? "AM" : "PM";
    h = h % 12 || 12;
    return `${h.toString().padStart(2, "0")}:${m} ${period}`;
}
addSlots(9, 0, 12, 0);    // morning 09:00–12:00
addSlots(13, 30, 16, 0);  // afternoon 13:30–16:00
addSlots(18, 0, 20, 50);  // evening 18:00–20:50
async function loadAppointments() {
  const res = await fetch("http://localhost:4000/appointments");
  const items = await res.json();
  list.innerHTML = "";
  items.forEach((a) => {
    const li = document.createElement("li");
    li.textContent = `${a.date} ${a.time} - ${a.doctor} - ${a.name} (${a.village}) - ${a.email} / ${a.phone}`;
    list.appendChild(li);
  });
}
 async function updateTimeOptions() {
    const selectedDateStr = dateInput.value;
    if (!selectedDateStr) return;

    const today = new Date().toISOString().split("T")[0];
    let slots = [...ALL_SLOTS];

    if (selectedDateStr === today) {
        slots = filterPastTimesForToday(slots);
    }
    const doctor = doctorInput.value;
    if (doctor) {
        const res  = await fetch("http://localhost:4000/appointments");
        const items = await res.json();
        const bookedTimes = items
            .filter(a => a.date === selectedDateStr && a.doctor === doctor)
            .map(a => a.time);

        slots = slots.filter(t => !bookedTimes.includes(t));
    }
    timeInput.innerHTML = "";
    const defaultOpt = document.createElement("option");
    defaultOpt.textContent = "Select time";
    defaultOpt.value = "";
    timeInput.appendChild(defaultOpt);

    slots.forEach(t => {
        const opt = document.createElement("option");
        opt.value = t;
        opt.textContent = to12Hour(t);
        timeInput.appendChild(opt);
    });
}
dateInput.addEventListener("change", updateTimeOptions);
doctorInput.addEventListener("change", updateTimeOptions);
function isAllowedTime(dateStr, timeStr) {
  const d = new Date(dateStr);
  const day = d.getDay();        

  if (day !== 0) {
    return true;                 
  }
  const [h, m] = timeStr.split(":").map(Number);
  const minutes = h * 60 + m;
  const start = 10 * 60;         // 10:00
  const end = 15 * 60;           // 15:00

  return minutes >= start && minutes < end;
}
// Form submit 
form.addEventListener("submit", async function (e) {
  e.preventDefault();
  const appointment = {
    name: nameInput.value.trim(),
    village: villageInput.value.trim(),
    email: emailInput.value.trim(),
    phone: phoneInput.value.trim(),
    doctor: doctorInput.value,
    date: dateInput.value,
    time: timeInput.value,
};
if (!appointment.name || !appointment.village ||
    !appointment.email || !appointment.phone ||
    !appointment.doctor || !appointment.date || !appointment.time) {
  return;
}
 const res = await fetch("http://localhost:4000/appointments", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(appointment),
});

if (!res.ok) {
  const data = await res.json();
  alert(data.message || "Slot already booked.");
  return;
}
alert(`Your slot is booked on ${appointment.date} at ${appointment.time}.`);

  form.reset();
  loadAppointments();
});

// page load  call
loadAppointments();