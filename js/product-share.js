(() => {
  document.addEventListener("click", async event => {
    const button = event.target.closest("[data-product-share]");
    if (!button) return;
    const url = button.dataset.shareUrl;
    const container = button.closest("article, .perfume-feature-layout, .premium-feature-layout, .perfume-details");
    const title = container?.querySelector("h2, h3")?.textContent.trim() || "Choice Gallery product";
    try {
      if (navigator.share) {
        await navigator.share({ title, text: title, url });
        return;
      }
    } catch (error) {
      if (error.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      const previous = button.textContent;
      button.textContent = "Link copied";
      setTimeout(() => { button.textContent = previous; }, 2200);
    } catch (_) {
      window.prompt("Copy this product link", url);
    }
  });
})();
