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
      // 表态按序号计数，保留 Waline 默认顺序。
      reaction: ["agree", "look_down", "sunglasses", "pick_nose", "awkward", "sleep"].map(
        (name) => new URL(`./waline-emojis-1.4.0/tieba/tieba_${name}.png`, import.meta.url).href,
      ),
      locale: {
        reaction0: "赞",
        reaction1: "不赞同",
        reaction2: "酷",
        reaction3: "一般",
        reaction4: "有点懵",
        reaction5: "困了",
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
