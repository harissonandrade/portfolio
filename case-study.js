const backLink = document.querySelector(".case-study-back");
const headerBack = document.querySelector(".case-study-header-back");
const caseStudyPage = document.body;

if (backLink && caseStudyPage && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    ([entry]) => {
      caseStudyPage.classList.toggle("case-study-back-hidden", !entry.isIntersecting);
      if (headerBack) {
        headerBack.tabIndex = entry.isIntersecting ? -1 : 0;
      }
    },
    {
      root: null,
      threshold: 0.2,
    },
  );

  observer.observe(backLink);
}

const video = document.querySelector(".case-study-video");
if (video) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const handleMotion = (e) => {
    if (e.matches) {
      video.pause();
    } else {
      video.play().catch(() => {});
    }
  };
  handleMotion(mq);
  mq.addEventListener("change", handleMotion);
}
