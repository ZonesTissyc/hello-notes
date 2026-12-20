(function () {
  "use strict";

  if (typeof katex === "undefined" || typeof renderMathInElement !== "function") return;

  function renderMath() {
    const root =
      document.querySelector(".md-content__inner") ||
      document.querySelector("article") ||
      document.body;

    renderMathInElement(root, {
      delimiters: [
        { left: "\\[", right: "\\]", display: true },
        { left: "\\(", right: "\\)", display: false },
      ],
      throwOnError: false,
      strict: "ignore",
      ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code", "option"],
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderMath);
  } else {
    renderMath();
  }
})();
