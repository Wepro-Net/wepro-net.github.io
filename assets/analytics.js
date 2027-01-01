/*
 * Wepro Network — Google Analytics 4 (one file for the whole site)
 *
 * 1. Put your Measurement ID below (from GA: Admin → Data streams → your web stream).
 * 2. Every page only needs this one line in <head>:
 *      <script src="/assets/analytics.js" defer></script>
 *
 * The script reads the page address and sends, with every page view:
 *   section  = first folder   (training, blog, services, myself, home)
 *   course   = second folder  (Network-101, JNCIA-Exam-Preparation, ISP-Network-Engineer-Life ...)
 *   lesson   = third folder   (2.The-OSI-Reference-Model ...)
 *   content_group = "Training / Network-101" style label
 * These go in a "lesson_view" event sent once per page (the normal page_view is sent too).
 * So a new course or blog series is counted on its own as soon as it has its own folder.
 */
(function () {
  var MEASUREMENT_ID = "G-L5S0JJG1R3";          // <-- change this
  var SITE_HOSTS = ["wepro-net.github.io"];      // only count visits on the real site

  if (!/^G-[A-Z0-9]+$/.test(MEASUREMENT_ID) || MEASUREMENT_ID === "G-XXXXXXXXXX") return;
  if (SITE_HOSTS.indexOf(location.hostname) === -1) return;

  var parts = location.pathname.split("/").filter(function (p) { return p && !/\.html?$/.test(p); });
  parts = parts.map(function (p) { try { return decodeURIComponent(p); } catch (e) { return p; } });
  var section = (parts[0] || "home").toLowerCase();
  var course = parts[1] || "(overview)";
  var lesson = parts[2] || "(overview)";
  var sectionName = { training: "Training", blog: "Blog", services: "Services", myself: "About", home: "Home" }[section]
    || section.charAt(0).toUpperCase() + section.slice(1);
  var group = parts[1] ? sectionName + " / " + course : sectionName;
  var info = { section: section, course: course, lesson: lesson };

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag("js", new Date());
  // The Google tag sends its own page_view on every load and does not carry our values.
  // So page views are counted by that automatic page_view, and the course data goes in
  // a separate "lesson_view" event (one per page load), which always carries it.
  var params = { content_group: group, section: section, course: course, lesson: lesson };
  gtag("set", params);
  gtag("config", MEASUREMENT_ID);
  gtag("event", "lesson_view", params);

  var s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtag/js?id=" + MEASUREMENT_ID;
  document.head.appendChild(s);

  function send(name, extra) {
    var p = { content_group: group, section: info.section, course: info.course, lesson: info.lesson };
    for (var k in extra) p[k] = extra[k];
    gtag("event", name, p);
  }

  function ready() {
    // Quiz: a reader opened an answer ("အဖြေကြည့်ရန်")
    var qs = document.querySelectorAll("ol.quiz details");
    Array.prototype.forEach.call(qs, function (d, i) {
      d.addEventListener("toggle", function () {
        if (d.open && !d.dataset.sent) { d.dataset.sent = "1"; send("quiz_answer_view", { question: i + 1 }); }
      });
    });

    // Lesson finished: the reader reached the previous/next links at the end of a lesson
    var end = document.querySelector("nav.pn") || document.querySelector("ol.quiz");
    if (end && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { send("lesson_complete", {}); io.disconnect(); }
      });
      io.observe(end);
    }

    // Moving to the next / previous lesson
    Array.prototype.forEach.call(document.querySelectorAll("nav.pn a"), function (a) {
      a.addEventListener("click", function () { send("lesson_nav", { direction: a.classList.contains("next") ? "next" : "previous" }); });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready); else ready();
})();
