"use strict";
// Form elements are selected by their IDs so each control can be validated.
const missionForm = document.getElementById("mission-form");
const formStatus = document.getElementById("form-status");

missionForm.addEventListener("submit", function (event) {
  event.preventDefault(); // Keep this school-project demo on the same page.
  const explorer = document.getElementById("visitor-name").value.trim();
  const category = document.getElementById("mission-type").value;
  if (!missionForm.reportValidity()) return;
  formStatus.textContent = `Transmission prepared, ${explorer}! Category: ${category}. This demo does not send the data to a server.`;
  window.location.hash = "submitted"; // A Window/Location object method/property.
});

missionForm.addEventListener("reset", function () {
  formStatus.textContent = "Form cleared. You can prepare a new transmission.";
});

// Arithmetic example: one light-year is the distance light travels in one year.
const distanceInput = document.getElementById("distance-input");
const distanceResult = document.getElementById("distance-result");
document.getElementById("calculate-distance").addEventListener("click", function () {
  const lightYears = Number(distanceInput.value);
  if (!Number.isFinite(lightYears) || lightYears < 0) {
    distanceResult.textContent = "Please enter a valid non-negative distance.";
    return;
  }
  const travelDays = lightYears * 365.25;
  distanceResult.textContent = `${lightYears.toLocaleString()} light-years = about ${travelDays.toLocaleString(undefined, { maximumFractionDigits: 1 })} days of light-travel time.`;
});

// Window resize event demonstrates a browser Window event method.
window.addEventListener("resize", function () {
  document.documentElement.style.setProperty("--viewport-width", `${window.innerWidth}px`);
});
