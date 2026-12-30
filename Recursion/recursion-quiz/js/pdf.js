/* ייצוא הדוח ל-PDF. html2pdf מצלם את ה-DOM, ולכן עברית ו-RTL מוצגות נכון. */
function downloadReportPdf(studentName) {
  const area = document.getElementById("reportArea");
  const date = new Date().toLocaleDateString("he-IL").replace(/\./g, "-");
  const safeName = studentName.trim().replace(/\s+/g, "_");
  const filename = `רקורסיה_${safeName}_${date}.pdf`;

  if (typeof window.html2pdf === "undefined") {
    window.print(); // גיבוי: הדפסה לקובץ PDF דרך הדפדפן
    return;
  }

  document.body.classList.add("pdf-mode");
  window
    .html2pdf()
    .set({
      margin: [10, 8, 10, 8],
      filename,
      image: { type: "jpeg", quality: 0.95 },
      html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      pagebreak: { mode: ["css", "legacy"], avoid: ["tr", ".pdf-keep"] },
    })
    .from(area)
    .save()
    .finally(() => document.body.classList.remove("pdf-mode"));
}
