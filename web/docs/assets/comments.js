const section = document.querySelector(".article-comments");
const status = section.querySelector(".comments-status");
const target = section.querySelector(".comments-thread");

async function showComments() {
  try {
    const { init } = await import("./waline-3.16.3/waline.js");
    init({
      el: target,
      serverURL: "https://comments-notes.ztcdream.com",
      path: "/" + (section.dataset.commentId || location.pathname).replace(/^\/+/, ""),
      lang: "zh-CN",
      dark: 'body[data-md-color-scheme="slate"]',
      meta: ["nick", "mail"],
      requiredMeta: ["nick"],
      login: "enable",
      emoji: ["bmoji", "bilibili", "tieba"].map(
        (name) => new URL(`./waline-emojis-1.4.0/${name}`, import.meta.url).href,
      ),
      imageUploader: false,
      search: false,
      pageview: false,
      reaction: false,
      locale: {
        placeholder: "写下你的问题或想法，支持 Markdown 和数学公式。",
        admin: "作者",
      },
    });
    status.hidden = true;
  } catch {
    status.textContent = "评论区暂时无法加载，请稍后刷新重试。";
  }
}

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    showComments();
  }, { rootMargin: "300px" });
  observer.observe(section);
} else {
  showComments();
}
